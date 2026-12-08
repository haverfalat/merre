import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

const REPO = process.env.GITHUB_REPOSITORY || 'haverfalat/merre';
const BRANCH = process.env.MERRE_SOURCE_BRANCH || 'main';
const RAW_BASE = `https://raw.githubusercontent.com/${REPO}/${BRANCH}`;
const IPA_ASSET = 'Merre-unsigned.ipa';
const NO_OTA_IPA_ASSET = 'Merre-noOTA-unsigned.ipa';

function cleanReleaseNotes(body) {
  const cleaned = (body ?? '')
    .replace(/<!-- merre-build-variants:start -->[\s\S]*?<!-- merre-build-variants:end -->/g, '')
    .trim();
  return cleaned || 'Bug fixes and improvements.';
}

function parseVersion(tag) {
  const match = /^v?(\d+\.\d+\.\d+(?:[-+].*)?)$/.exec(tag ?? '');
  return match ? match[1] : null;
}

async function fetchReleases(token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'merre-source-generator',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const releases = [];
  for (let page = 1; page <= 10; page += 1) {
    const url = `https://api.github.com/repos/${REPO}/releases?per_page=100&page=${page}`;
    const res = await fetch(url, { headers });
    if (!res.ok) {
      throw new Error(`GitHub API ${res.status}: ${await res.text()}`);
    }
    const batch = await res.json();
    if (!Array.isArray(batch) || batch.length === 0) break;
    releases.push(...batch);
    if (batch.length < 100) break;
  }
  return releases;
}

function buildSources(releases, appConfig) {
  const expo = appConfig.expo;
  const bundleId = expo.ios?.bundleIdentifier || 'hu.tkterkep.app';
  const iconURL = `${RAW_BASE}/assets/branding/icon.png`;
  const appDescription =
    'Élő magyar közösségi közlekedési térkép (BKK, MÁV, Volán) valós idejű járműkövetéssel, menetrendekkel és iOS Live Activity támogatással.';

  const published = releases
    .filter((r) => !r.draft && !r.prerelease && parseVersion(r.tag_name))
    .sort((a, b) => new Date(b.published_at || b.created_at).getTime() - new Date(a.published_at || a.created_at).getTime());

  const versions = [];
  const noOtaVersions = [];

  for (const release of published) {
    const version = parseVersion(release.tag_name);
    const date = release.published_at || release.created_at;
    const localizedDescription = cleanReleaseNotes(release.body);
    const assets = Array.isArray(release.assets) ? release.assets : [];

    const ipa = assets.find((a) => a.name === IPA_ASSET && a.size > 0);
    if (ipa) {
      versions.push({
        version,
        date,
        localizedDescription,
        downloadURL: ipa.browser_download_url,
        size: ipa.size,
        minOSVersion: '16.4',
      });
    }

    const noOtaIpa = assets.find((a) => a.name === NO_OTA_IPA_ASSET && a.size > 0);
    if (noOtaIpa) {
      noOtaVersions.push({
        version,
        date,
        localizedDescription,
        downloadURL: noOtaIpa.browser_download_url,
        size: noOtaIpa.size,
        minOSVersion: '16.4',
      });
    }
  }

  const privacy = {};
  const locationPlugin = (expo.plugins || []).find((p) => Array.isArray(p) && p[0] === 'expo-location');
  const cameraPlugin = (expo.plugins || []).find((p) => Array.isArray(p) && p[0] === 'expo-camera');
  if (locationPlugin?.[1]?.locationWhenInUsePermission) {
    privacy.NSLocationWhenInUseUsageDescription = locationPlugin[1].locationWhenInUsePermission;
  }
  if (locationPlugin?.[1]?.locationAlwaysAndWhenInUsePermission) {
    privacy.NSLocationAlwaysAndWhenInUseUsageDescription =
      locationPlugin[1].locationAlwaysAndWhenInUsePermission;
  }
  if (cameraPlugin?.[1]?.cameraPermission) {
    privacy.NSCameraUsageDescription = cameraPlugin[1].cameraPermission;
  }

  // AltStore / SideStore / Feather / LiveContainer / StikStore compatible source (AltSource v2)
  const altSource = {
    $schema: 'https://github.com/SideStore/sidestore-source-types/raw/main/schema.json',
    name: expo.name || 'Merre',
    subtitle: 'Élő magyar közösségi közlekedési térkép',
    description: appDescription,
    iconURL,
    website: `https://github.com/${REPO}`,
    tintColor: '009EE3',
    identifier: 'hu.tkterkep.source',
    sourceURL: `${RAW_BASE}/apps.json`,
    apps: versions.length
      ? [
          {
            name: expo.name || 'Merre',
            bundleIdentifier: bundleId,
            developerName: 'haverfalat',
            subtitle: 'Élő magyar közösségi közlekedési térkép',
            localizedDescription: appDescription,
            iconURL,
            tintColor: '009EE3',
            category: 'navigation',
            versions,
            appPermissions: {
              entitlements: ['aps-environment'],
              privacy,
            },
          },
        ]
      : [],
    news: [],
  };

  // ESign / Scarlet / Ksign compatible source
  const latest = versions[0];
  const latestNoOta = noOtaVersions[0];
  const esignApps = [];
  if (latest) {
    esignApps.push({
      name: expo.name || 'Merre',
      bundleIdentifier: bundleId,
      developerName: 'haverfalat',
      version: latest.version,
      versionDate: latest.date,
      versionDescription: latest.localizedDescription,
      downloadURL: latest.downloadURL,
      iconURL,
      localizedDescription: appDescription,
      size: latest.size,
      type: 1,
      category: 'Navigation',
    });
  }
  if (latestNoOta) {
    esignApps.push({
      name: `${expo.name || 'Merre'} (noOTA)`,
      bundleIdentifier: bundleId,
      developerName: 'haverfalat',
      version: latestNoOta.version,
      versionDate: latestNoOta.date,
      versionDescription: `${latestNoOta.localizedDescription}\n\nOTA frissítés nélküli kiadás.`,
      downloadURL: latestNoOta.downloadURL,
      iconURL,
      localizedDescription: `${appDescription} (OTA frissítés nélküli verzió.)`,
      size: latestNoOta.size,
      type: 1,
      category: 'Navigation',
    });
  }

  const esignSource = {
    name: expo.name || 'Merre',
    identifier: 'hu.tkterkep.esign',
    subtitle: 'Élő magyar közösségi közlekedési térkép',
    description: appDescription,
    iconURL,
    website: `https://github.com/${REPO}`,
    sourceURL: `${RAW_BASE}/esign.json`,
    apps: esignApps,
  };

  return { altSource, esignSource, versionCount: versions.length };
}

async function main() {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
  const [releases, appJsonRaw] = await Promise.all([
    fetchReleases(token),
    readFile(path.join(ROOT, 'app.json'), 'utf8'),
  ]);
  const appConfig = JSON.parse(appJsonRaw);
  const { altSource, esignSource, versionCount } = buildSources(releases, appConfig);

  await Promise.all([
    writeFile(path.join(ROOT, 'apps.json'), `${JSON.stringify(altSource, null, 2)}\n`, 'utf8'),
    writeFile(path.join(ROOT, 'esign.json'), `${JSON.stringify(esignSource, null, 2)}\n`, 'utf8'),
  ]);

  console.log(`Updated apps.json and esign.json (${versionCount} iOS release(s)).`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
