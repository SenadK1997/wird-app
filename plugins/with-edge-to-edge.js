// Google Play asks apps that target Android 15+ to turn on edge-to-edge with AndroidX's
// `enableEdgeToEdge()`, so the screen also runs edge-to-edge on Android 14 and older ("Edge-to-edge
// may not display for all users"), and it is the replacement Play names for the deprecated
// Window.setStatusBarColor / setNavigationBarColor calls. It is called before `super.onCreate`, as
// Android's guide says. (React Native's own edge-to-edge setup still contains those calls for old
// Android versions; that part is inside React Native and cannot be changed from the app.)
const { withMainActivity } = require('expo/config-plugins');

const IMPORT = 'import androidx.activity.enableEdgeToEdge';
const CALL = 'enableEdgeToEdge()';

module.exports = function withEdgeToEdge(config) {
  return withMainActivity(config, (config) => {
    if (config.modResults.language !== 'kt') return config;
    let src = config.modResults.contents;
    if (!src.includes(IMPORT)) {
      src = src.replace(/^(package [^\n]+\n)/m, `$1\n${IMPORT}\n`);
    }
    if (!src.includes(CALL)) {
      // The first super.onCreate( inside onCreate.
      src = src.replace(/^(\s*)super\.onCreate\(/m, `$1${CALL}\n$1super.onCreate(`);
    }
    config.modResults.contents = src;
    return config;
  });
};
