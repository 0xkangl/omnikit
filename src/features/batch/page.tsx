import { toolRoute } from "../tool-route";
import BatchPage from "./batch-page";

export default toolRoute("batch", BatchPage, {
  faqCount: 0,
  stepCount: 0,
  useToolDescription: true,
});
