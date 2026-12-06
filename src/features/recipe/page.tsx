import { toolRoute } from "../tool-route";
import RecipePage from "./recipe-page";

export default toolRoute("recipe", RecipePage, {
  faqCount: 0,
  stepCount: 0,
  useToolDescription: true,
});
