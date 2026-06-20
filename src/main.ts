import { createApp } from 'vue';
import { createPinia } from 'pinia';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';

import App from './App.vue';
import router, { installAuthGuard } from './router';

import 'remixicon/fonts/remixicon.css';
import './styles/index.css';

const app = createApp(App);
const pinia = createPinia();
pinia.use(piniaPluginPersistedstate);

app.use(pinia);

// Auth guard needs Pinia installed before it runs
installAuthGuard(router);

app.use(router);
app.mount('#app');
