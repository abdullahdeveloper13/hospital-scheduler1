const appJson = require('./app.json');

module.exports = {
  ...appJson.expo,
  extra: {
    ...appJson.expo.extra,
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? appJson.expo.extra?.supabaseUrl,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? appJson.expo.extra?.supabaseAnonKey,
    appUrl: process.env.EXPO_PUBLIC_APP_URL ?? appJson.expo.extra?.appUrl,
  },
};
