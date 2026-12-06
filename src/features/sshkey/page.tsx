import { toolRoute } from "../tool-route";
import SshKeyPage from "./sshkey-page";

export default toolRoute("sshkey", SshKeyPage, {
  faqCount: 4,
  stepCount: 4,
  stepSuffix: "Desc",
});
