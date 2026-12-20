import fs from 'node:fs';
import path from 'node:path';

/**
 * Patch react-native-maps RNMapsSpecs-generated.cpp for React Native 0.89+.
 * RN 0.89 deprecated the JavaTurboModule::invokeJavaMethod overload taking
 * cachedMethodId, and Android CMake compiles with -Werror,-Wdeprecated-declarations.
 */
function patchReactNativeMapsJni() {
  const targetPath = path.join(
    process.cwd(),
    'node_modules/react-native-maps/android/src/main/jni/RNMapsSpecs-generated.cpp',
  );

  if (!fs.existsSync(targetPath)) {
    return;
  }

  const original = fs.readFileSync(targetPath, 'utf8');
  if (!original.includes('cachedMethodId')) {
    return;
  }

  const pattern =
    /[^\S\r\n]*static jmethodID cachedMethodId = nullptr;\r?\n[^\S\r\n]*return (static_cast<JavaTurboModule &>\(turboModule\)\.invokeJavaMethod\([^\r\n]+), cachedMethodId\);/g;

  const updated = original.replace(pattern, (_match, callPrefix) => `  return ${callPrefix});`);

  if (updated !== original) {
    fs.writeFileSync(targetPath, updated, 'utf8');
    console.log('Patched RNMapsSpecs-generated.cpp for React Native 0.89+');
  }
}

patchReactNativeMapsJni();
