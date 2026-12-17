const local = ["localhost", "127.0.0.1", "[::1]", ""].includes(location.hostname);
const ENTRY = local ? "../backend/api/index.php" : "api/index.php";

export const apiUrl = (path) => `${ENTRY}?r=${path.replace(/^\/(api\/v1\/)?/, "")}`;
