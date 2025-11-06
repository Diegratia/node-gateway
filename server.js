import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import cors from "cors";
import morgan from "morgan";
import bodyParser from "body-parser";

// ----------------------------
// 🧭 SERVICE MAP (mirror dari NGINX map)
// ----------------------------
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
  TrxVisitor: "http://trx-visitor:5025",
  Card: "http://card:5026",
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

const app = express();
app.use(cors());
app.use(morgan("dev"));
app.use(bodyParser.json({ limit: "100mb" }));
app.use(bodyParser.urlencoded({ limit: "100mb", extended: true }));

const PORT = 5000;

// ----------------------------
// 🔹 Root & Health Check
// ----------------------------
app.get("/", (req, res) => {
  res.json({ status: "OK", message: "Gateway running on port 5000" });
});

app.get("/hc", async (req, res) => {
  try {
    const fetch = (await import("node-fetch")).default;
    const response = await fetch("http://gateway-health-api:8080/hc");
    const json = await response.json();
    res.json(json);
  } catch (err) {
    res.status(500).json({ status: "ERROR", message: err.message });
  }
});

// ----------------------------
// 📁 Upload Routes
// ----------------------------
const uploadRoutes = {
  "/Uploads/BuildingImages": "http://mst-building:5010",
  "/Uploads/FloorplanImages": "http://mst-floorplan:5014",
  "/Uploads/MemberFaceImages": "http://mst-member:5016",
  "/Uploads/visitorFaceImages": "http://visitor:5019",
};

for (const [route, target] of Object.entries(uploadRoutes)) {
  app.use(
    route,
    createProxyMiddleware({
      target,
      changeOrigin: true,
      proxyTimeout: 30000,
      onError: (err, req, res) => {
        res
          .status(502)
          .json({ error: "Upload service unavailable", details: err.message });
      },
    })
  );
}

// ----------------------------
// 🚀 Dynamic API Proxy
// ----------------------------
app.use("/api/:service/*", async (req, res, next) => {
  const { service } = req.params;
  const target = serviceMap[service];

  // Handle OPTIONS (CORS preflight)
  if (req.method === "OPTIONS") {
    res.header("Access-Control-Allow-Origin", "*");
    res.header(
      "Access-Control-Allow-Methods",
      "GET, POST, PUT, DELETE, OPTIONS"
    );
    res.header(
      "Access-Control-Allow-Headers",
      "Authorization, Content-Type, X-BIOPEOPLETRACKING-API-KEY"
    );
    return res.sendStatus(204);
  }

  if (!target) {
    return res.status(404).json({ error: `Service ${service} not found` });
  }

  // Forward headers
  req.headers["x-real-ip"] = req.ip;
  req.headers["x-forwarded-for"] = req.headers["x-forwarded-for"]
    ? `${req.headers["x-forwarded-for"]}, ${req.ip}`
    : req.ip;
  req.headers["x-forwarded-proto"] = req.protocol;

  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite: { [`^/api/${service}`]: "" },
    onError: (err, req, res) => {
      res
        .status(502)
        .json({ error: `Upstream ${service} failed`, details: err.message });
    },
  })(req, res, next);
});

// ----------------------------
app.listen(PORT, () => {
  console.log(`🚀 Gateway listening on port ${PORT}`);
});
