import { createRoot } from 'react-dom/client';
import 'tdesign-react/es/style/index.css';
import './styles.css';
import App from './App';

async function bootstrap() {
  const { worker } = await import('./mocks/browser');
  await worker.start({
    onUnhandledRequest: 'bypass',
    quiet: true,
    serviceWorker: { url: '/mockServiceWorker.js' },
  });
  createRoot(document.getElementById('root')!).render(<App />);
}

void bootstrap();
