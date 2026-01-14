import express from 'express';
import cors from 'cors';
import https from 'https';
import { XMLParser } from 'fast-xml-parser';

const app = express();
const PORT = 4000;

app.use(cors());
app.use(express.json());

// XML Parser configuration
const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '_',
  isArray: (name) => ['door', 'cn', 'objectClass', 'plasecCameraDN', 'plasecdoorAgroupDN', 'plasecgroupDN', 'plasecpanelManuf', 'mode', 'stat', 'status'].includes(name)
});

// Store credentials in memory (in production, use proper session management)
let credentials = null;

// Helper to make HTTPS requests to ACM server
function makeACMRequest(acmServer, path, method = 'GET', auth, body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: acmServer,
      port: 443,
      path: path,
      method: method,
      headers: {
        'Authorization': 'Basic ' + Buffer.from(`${auth.username}:${auth.password}`).toString('base64'),
        'Accept': 'application/xml',
        'Content-Type': 'application/xml'
      },
      rejectUnauthorized: false // ACM often uses self-signed certs
    };

    if (body) {
      options.headers['Content-Length'] = Buffer.byteLength(body);
    }

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode === 401) {
          reject({ status: 401, message: 'Invalid credentials' });
        } else if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve({ data, statusCode: res.statusCode });
        } else {
          reject({ status: res.statusCode, message: data });
        }
      });
    });

    req.on('error', (e) => reject({ status: 500, message: e.message }));

    if (body) {
      req.write(body);
    }
    req.end();
  });
}

// Fetch real-time door status from ACM
async function fetchDoorStatus(acmServer, auth, doorDns) {
  if (!doorDns || doorDns.length === 0) {
    return { modes: {}, stats: {} };
  }

  // Build request body with door DNs separated by "/"
  const dnsString = doorDns.join('/');
  const requestBody = `<door_dns>${dnsString}</door_dns>`;

  try {
    const { data } = await makeACMRequest(acmServer, '/doors/show_status.xml', 'GET', auth, requestBody);
    console.log('Door status raw response:', data);
    const parsed = parser.parse(data);
    console.log('Door status parsed:', JSON.stringify(parsed, null, 2));

    const result = { modes: {}, stats: {} };

    // Parse modes - API 1.04+ format: modes is array of [dn, mode] pairs
    const doors = parsed.doors || parsed.hash?.doors;
    if (doors?.modes) {
      const modesData = doors.modes.mode || doors.modes;
      if (Array.isArray(modesData)) {
        modesData.forEach(modeEntry => {
          if (Array.isArray(modeEntry?.mode)) {
            // Format: [dn, modeString]
            const dn = modeEntry.mode[0];
            const modeStr = modeEntry.mode[1];
            if (dn) result.modes[dn] = modeStr || '';
          }
        });
      }
    }

    // Parse stats - API 1.04+ format: stats is array of {dn, status[]} objects
    if (doors?.stats) {
      const statsData = doors.stats.stat || doors.stats;
      const statsArray = Array.isArray(statsData) ? statsData : [statsData];
      statsArray.forEach(statEntry => {
        if (statEntry?.dn) {
          // Handle nested structure: status is array containing object with status array
          let statusArray = [];
          if (Array.isArray(statEntry.status) && statEntry.status[0]?.status) {
            statusArray = statEntry.status[0].status;
          } else if (statEntry.status?.status) {
            statusArray = statEntry.status.status;
          } else if (Array.isArray(statEntry.status)) {
            statusArray = statEntry.status;
          }
          result.stats[statEntry.dn] = Array.isArray(statusArray) ? statusArray : [statusArray];
        }
      });
    }

    return result;
  } catch (error) {
    console.error('Failed to fetch door status:', error.message);
    return { modes: {}, stats: {} };
  }
}

// Determine lock status from mode string and stats
function determineLockStatus(modeStr, stats) {
  // Status array indices: 0=Comms, 1=Lock, 2=Power, 3=Tamper, 4=Battery, 5=Forced, 6=Held, 7=Position

  // Check for forced open (index 5)
  if (stats && stats[5] === 'alarm') {
    return 'forced';
  }

  // Check Lock status (index 1) - 'alarm' means lock is not engaged (unlocked)
  if (stats && stats[1] === 'alarm') {
    return 'unlocked';
  }

  // Check mode string for unlock status (e.g., "Unlocked" mode)
  if (modeStr) {
    const modeLower = modeStr.toLowerCase();
    if (modeLower === 'unlocked' || modeLower.includes('unlock')) {
      return 'unlocked';
    }
  }

  // Default: lock is normal/engaged = locked
  return 'locked';
}

// Login endpoint - validates credentials and stores them
app.post('/api/login', async (req, res) => {
  const { server, username, password } = req.body;

  if (!server || !username || !password) {
    return res.status(400).json({ error: 'Server, username and password are required' });
  }

  try {
    // Test credentials by fetching doors
    await makeACMRequest(server, '/doors.xml', 'GET', { username, password });
    credentials = { server, username, password };
    res.json({ success: true, message: 'Connected to ACM server' });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message || 'Connection failed' });
  }
});

// Logout endpoint
app.post('/api/logout', (req, res) => {
  credentials = null;
  res.json({ success: true });
});

// Get all doors
app.get('/api/doors', async (req, res) => {
  if (!credentials) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const { data } = await makeACMRequest(credentials.server, '/doors.xml', 'GET', credentials);
    const parsed = parser.parse(data);

    // Extract door data
    const doors = parsed.doors?.door || [];

    // Get all door DNs for status lookup
    const doorDns = doors.map(door => door.dn).filter(Boolean);

    // Fetch real-time status for all doors
    const statusData = await fetchDoorStatus(credentials.server, credentials, doorDns);

    // Extract and simplify door data with real-time status
    const simplifiedDoors = doors.map(door => {
      const dn = door.dn;

      // Get real-time status from ACM
      const modeStr = statusData.modes[dn] || '';
      const stats = statusData.stats[dn] || [];

      // Determine lock status from real-time data
      const lockStatus = determineLockStatus(modeStr, stats);

      // Get door position from stats (index 7)
      const doorPosition = stats[7] || '';

      return {
        dn: dn,
        id: door.cns?.cn?.[0] || door.plasecAddress,
        name: door.plasecName || 'Unnamed Door',
        location: door.plasecLocation || '',
        altName: door.plasecAltname || '',
        address: door.plasecAddress,
        installed: door.plasecInstalled === 'TRUE',
        doorMode: modeStr || door.plasecdoorDoormode,
        lockStatus: lockStatus,
        doorPosition: doorPosition,
        accessTime: door.plasecdoorAccesstime,
        heldOpenTime: door.plasecdoorHotime,
        preAlarm: door.plasecdoorPrealarm,
        // Include status details for debugging/display
        statusDetails: {
          communications: stats[0] || 'unknown',
          lock: stats[1] || 'unknown',
          power: stats[2] || 'unknown',
          tamper: stats[3] || 'unknown',
          battery: stats[4] || 'unknown',
          forced: stats[5] || 'unknown',
          held: stats[6] || 'unknown'
        }
      };
    });

    res.json({ doors: simplifiedDoors });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

// Door actions
app.post('/api/doors/:doorDn/action', async (req, res) => {
  if (!credentials) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  const { doorDn } = req.params;
  const { action } = req.body;

  // Action mapping for ACM API
  const actionPaths = {
    'grant': `/doors/${encodeURIComponent(doorDn)}/grant.xml`,
    'lock': `/doors/${encodeURIComponent(doorDn)}/lock.xml`,
    'unlock': `/doors/${encodeURIComponent(doorDn)}/unlock.xml`,
    'restore': `/doors/${encodeURIComponent(doorDn)}/restore.xml`
  };

  if (!actionPaths[action]) {
    return res.status(400).json({ error: 'Invalid action. Use: grant, lock, unlock, or restore' });
  }

  try {
    await makeACMRequest(credentials.server, actionPaths[action], 'POST', credentials);
    res.json({ success: true, message: `Door ${action} command sent` });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`ACM Proxy Server running on http://localhost:${PORT}`);
});
