import express from "express";
import fs from "fs";
import YAML from "yaml";
import swaggerUi from "swagger-ui-express";
import userRoutes from "./userRoutes.js";
import docRoutes from "./docRoutes.js";
import appointmentRoutes from "./appointmentRoutes.js";
import prescriptionRoutes from  "./prescriptionRoutes.js";
import chatRoutes from "./charRoutes.js";
import { authenticate } from "../middleware/auth.js";


const router = express.Router();

router.use(authenticate);

router.use("/users", userRoutes);
router.use("/doctors", docRoutes);
router.use("/appointments", appointmentRoutes);
router.use("/prescriptions", prescriptionRoutes);
router.use("/chat", chatRoutes);


const openapiFile = fs.readFileSync(
    'src/docs/openapi.yaml',
    'utf8'
  );
  
  const swaggerDocument = YAML.parse(openapiFile);
  
  router.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerDocument, {
      swaggerOptions: {
        persistAuthorization: true,
      },
      customJsStr: `
        (function () {
          const originalFetch = window.fetch.bind(window);

          function applyBearerToken(token) {
            const apply = function () {
              if (window.ui && typeof window.ui.preauthorizeApiKey === "function") {
                window.ui.preauthorizeApiKey("BearerAuth", token);
                return true;
              }
              return false;
            };
            if (!apply()) {
              setTimeout(apply, 200);
            }
          }

          function clearBearerToken() {
            if (window.ui && window.ui.authActions && window.ui.authActions.logout) {
              window.ui.authActions.logout(["BearerAuth"]);
            }
          }

          window.fetch = async function () {
            const response = await originalFetch.apply(this, arguments);
            try {
              const requestUrl = String(arguments[0] && arguments[0].url ? arguments[0].url : arguments[0]);
              if (response.ok && requestUrl.indexOf("/users/login") !== -1) {
                const data = await response.clone().json();
                if (data && data.token) {
                  applyBearerToken(data.token);
                }
              }
              if (response.ok && requestUrl.indexOf("/users/logout") !== -1) {
                clearBearerToken();
              }
            } catch (error) {}
            return response;
          };
        })();
      `,
    })
  );

export default router;