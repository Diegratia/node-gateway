// gateway.js
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const proxy = require("express-http-proxy");
const morgan = require("morgan");
const { default: chalk } = require("chalk");

const app = express();
app.use(cors());
app.use(morgan("dev"));

const baseHost = process.env.BASE_HOST || "127.0.0.1";
const PORT = process.env.PORT || 5000;

console.log(chalk.cyan(`🌐 Gateway starting on ${baseHost}:${PORT}`));

// =============================
// 🔧 MAP semua service di sini
// =============================
const serviceMap = {
  Auth: `http://${baseHost}:5001`,
  UserGroup: `http://${baseHost}:5001`,
  FloorplanDevice: `http://${baseHost}:5003`,
  FloorplanMaskedArea: `http://${baseHost}:5004`,
  MstAccessCctv: `http://${baseHost}:5005`,
  MstAccessControl: `http://${baseHost}:5006`,
  MstApplication: `http://${baseHost}:5007`,
  MstBleReader: `http://${baseHost}:5008`,
  MstBrand: `http://${baseHost}:5009`,
  MstBuilding: `http://${baseHost}:5010`,
  MstDepartment: `http://${baseHost}:5011`,
  MstDistrict: `http://${baseHost}:5012`,
  MstFloor: `http://${baseHost}:5013`,
  MstFloorplan: `http://${baseHost}:5014`,
  MstIntegration: `http://${baseHost}:5015`,
  MstMember: `http://${baseHost}:5016`,
  MstOrganization: `http://${baseHost}:5017`,
  TrackingTransaction: `http://${baseHost}:5018`,
  Visitor: `http://${baseHost}:5019`,
  BlacklistArea: `http://${baseHost}:5020`,
  BleReaderNode: `http://${baseHost}:5021`,
  AlarmRecordTracking: `http://${baseHost}:5002`,
  MstEngine: `http://${baseHost}:5022`,
  CardRecord: `http://${baseHost}:5024`,
  TrxVisitor: `http://${baseHost}:5025`,
  Card: `http://${baseHost}:5026`,
  AlarmTriggers: `http://${baseHost}:5027`,
  CardAccess: `http://${baseHost}:5028`,
  MonitoringConfig: `http://${baseHost}:5029`,
  Geofence: `http://${baseHost}:5030`,
  Analytics: `http://${baseHost}:5031`,
  JobsScheduler: `http://${baseHost}:5032`,
};

// =============================
// 🧠 PROXY utama
// =============================

Object.entries(serviceMap).forEach(([svc, target]) => {
  app.use(
    "/",
    proxy(target, {
      proxyReqPathResolver: (req) => {
        console.log(chalk.gray(`➡️  [${svc}] → ${target}${req.url}`));
        return req.url; // kirim path utuh (misal /api/Auth/login)
      },
      proxyErrorHandler: (err, res, next) => {
        console.error(chalk.red(`❌ Proxy error for ${svc}: ${err.message}`));
        res.status(502).json({
          success: false,
          msg: `Service ${svc} unavailable`,
        });
      },
    })
  );
});

// =============================
// 📂 STATIC UPLOAD ROUTES
// =============================
app.use("/Uploads/BuildingImages", proxy(serviceMap.MstBuilding));
app.use("/Uploads/FloorplanImages", proxy(serviceMap.MstFloorplan));
app.use("/Uploads/MemberFaceImages", proxy(serviceMap.MstMember));
app.use("/Uploads/visitorFaceImages", proxy(serviceMap.Visitor));

// =============================
// ❤️ HEALTH CHECK & ROOT
// =============================
app.get("/", (req, res) => {
  res.json({
    status: "OK",
    message: "Gateway running",
    host: baseHost,
    port: PORT,
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(chalk.green(`🚀 Gateway listening on port ${PORT}`));
});

