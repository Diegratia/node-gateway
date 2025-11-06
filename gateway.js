const gateway = require("fast-gateway");
const cors = require("cors");
const morgan = require("morgan");
const bodyParser = require("body-parser");

const serviceMap = {
  Auth: "http://auth:5001",
  UserGroup: "http://auth:5001",
  FloorplanDevice: "http://floorplan-device:5003",
  FloorplanMaskedArea: "http://floorplan-masked-area:5004",
  MstAccessCctv: "http://mst-accesscctv:5005",
  MstAccessControl: "http://mst-accesscontrol:5006",
  MstApplication: "http://mst-application:5007",
  MstBleReader: "http://mst-blereader:5008",
  MstBrand: "http://mst-brand:5009",
  MstBuilding: "http://mst-building:5010",
  MstDepartment: "http://mst-department:5011",
  MstDistrict: "http://mst-district:5012",
  MstFloor: "http://mst-floor:5013",
  MstFloorplan: "http://mst-floorplan:5014",
  MstIntegration: "http://mst-integration:5015",
  MstMember: "http://mst-member:5016",
  MstOrganization: "http://mst-organization:5017",
  TrackingTransaction: "http://tracking-transaction:5018",
  Visitor: "http://visitor:5019",
  BlacklistArea: "http://blacklist-area:5020",
  BleReaderNode: "http://ble-reader-node:5021",
  AlarmRecordTracking: "http://alarm-record-tracking:5002",
  MstEngine: "http://mst-engine:5022",
  CardRecord: "http://card-record:5024",
  Card: "http://card:5026",
  TrxVisitor: "http://trx-visitor:5025",
  AlarmTriggers: "http://alarm-triggers:5027",
  AlarmCategorySettings: "http://alarm-triggers:5027",
  TimeGroup: "http://card-access:5028",
  TimeBlock: "http://card-access:5028",
  CardGroup: "http://card-access:5028",
  CardAccess: "http://card-access:5028",
  MonitoringConfig: "http://monitoring-config:5029",
  Geofence: "http://geofence:5030",
  Boundary: "http://geofence:5030",
  StayOnArea: "http://geofence:5030",
  Overpopulating: "http://geofence:5030",
  AlarmAnalytics: "http://analytics:5031",
  AlarmAnalyticsIncident: "http://analytics:5031",
  TrackingAnalytics: "http://analytics:5031",
  Dashboard: "http://analytics:5031",
  JobsScheduler: "http://jobs-scheduler:5032",
};

// Create the gateway
const server = gateway({
  middlewares: [
    cors(),
    morgan("dev"),
    bodyParser.json({ limit: "100mb" }),
    bodyParser.urlencoded({ limit: "100mb", extended: true }),
  ],

  routes: [
    // Auto route for each service
    ...Object.entries(serviceMap).map(([svc, target]) => ({
      prefix: `/api/${svc}`,
      target,
      hooks: {
        onRequest: (req, res) => {
          req.url = req.url.replace(new RegExp(`^/api/${svc}`), "");
          req.headers["x-real-ip"] = req.ip;
          req.headers["x-forwarded-for"] =
            (req.headers["x-forwarded-for"] || "") + `,${req.ip}`;
          req.headers["x-forwarded-proto"] = req.protocol;
          return req;
        },
      },
    })),

    // Static upload proxies
    { prefix: "/Uploads/BuildingImages", target: "http://mst-building:5010" },
    { prefix: "/Uploads/FloorplanImages", target: "http://mst-floorplan:5014" },
    { prefix: "/Uploads/MemberFaceImages", target: "http://mst-member:5016" },
    { prefix: "/Uploads/visitorFaceImages", target: "http://visitor:5019" },
  ],
});

// Health & root routes
server.get("/", (req, res) => {
  res.json({ status: "OK", message: "Gateway running on port 5000" });
});

server.get("/hc", async (req, res) => {
  try {
    const fetch = (await import("node-fetch")).default;
    const response = await fetch("http://gateway-health-api:8080/hc");
    const json = await response.json();
    res.json(json);
  } catch (err) {
    res.status(500).json({ status: "ERROR", message: err.message });
  }
});

// Start server
server.start(5000).then(() => {
  console.log("🚀 Gateway listening on port 5000");
});
