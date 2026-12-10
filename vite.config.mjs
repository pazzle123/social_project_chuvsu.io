export default {
  base: process.env.SHKOLOTA_PAGES === 'true' ? '/social_project_chuvsu.io/' : '/',
  server: {
    host: '127.0.0.1',
    proxy: { '/api': 'http://127.0.0.1:4173' },
  },
};
