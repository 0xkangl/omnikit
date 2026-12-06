import { toolRoute } from "../tool-route";
import PasswordPage from "./password-page";

export default toolRoute("password", PasswordPage, {
  stepCount: 5,
  stepSuffix: "Desc",
});
