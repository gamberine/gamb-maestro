const required = [
  "CI_API_V4_URL",
  "CI_PROJECT_ID",
  "CI_PROJECT_URL",
  "CI_COMMIT_SHORT_SHA",
  "CI_JOB_TOKEN",
  "GAMB_RELEASE_TAG",
  "GAMB_RELEASE_VERSION",
];

for (const name of required) {
  if (!process.env[name]) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
}

const {
  CI_API_V4_URL: apiUrl,
  CI_PROJECT_ID: projectId,
  CI_PROJECT_URL: projectUrl,
  CI_COMMIT_SHORT_SHA: shortSha,
  CI_JOB_TOKEN: jobToken,
  GAMB_RELEASE_TAG: tag,
  GAMB_RELEASE_VERSION: version,
} = process.env;

const files = [
  [`gamb-maestro-${version}-windows.zip`, "package"],
  [`gamb-maestro-skills-${version}.zip`, "package"],
  [`gamb-maestro-vscode-${version}.vsix`, "package"],
  ["MANIFEST-SHA256.txt", "other"],
];

const releaseBase = `${apiUrl}/projects/${encodeURIComponent(projectId)}/releases/${encodeURIComponent(tag)}`;
const headers = { "JOB-TOKEN": jobToken, "Content-Type": "application/json" };

const listResponse = await fetch(`${releaseBase}/assets/links`, { headers });
if (!listResponse.ok) {
  throw new Error(`Unable to list release links: ${listResponse.status} ${await listResponse.text()}`);
}

const currentLinks = await listResponse.json();

for (const [name, linkType] of files) {
  const link = currentLinks.find((item) => item.name === name);
  if (!link) {
    throw new Error(`Release ${tag} is missing asset link: ${name}`);
  }

  const url = `${projectUrl}/-/raw/${shortSha}/outputs/${name}`;
  const response = await fetch(`${releaseBase}/assets/links/${link.id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      name,
      url,
      direct_asset_path: `/${name}`,
      link_type: linkType,
    }),
  });

  if (!response.ok) {
    throw new Error(`Unable to update ${name}: ${response.status} ${await response.text()}`);
  }

  console.log(`Updated ${name} for Gamb Maestro ${version}.`);
}
