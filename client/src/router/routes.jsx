import RootLayout from '../pages/RootLayout';
import ErrorPage from '../pages/ErrorPage/ErrorPage';
import NotFoundPage from '../pages/NotFoundPage/NotFoundPage';
import FullPageLoader from '../components/ui/FullPageLoader/FullPageLoader';
import { sessionMiddleware, requireAuth, redirectIfAuthenticated } from './middleware';
import { homeLoader, chatLoader, keepChatData } from './loaders';

// Each page is its own chunk, loaded when first visited.
const page = (importer) => async () => ({ Component: (await importer()).default });

export const routes = [
  {
    path: '/',
    Component: RootLayout,
    HydrateFallback: FullPageLoader,
    ErrorBoundary: ErrorPage,
    middleware: [sessionMiddleware],
    // A root loader makes the router run middleware on the very first load too.
    loader: () => null,
    children: [
      { index: true, loader: homeLoader },
      {
        middleware: [redirectIfAuthenticated],
        children: [
          { path: 'login', lazy: page(() => import('../pages/AuthPage/AuthPage')) },
          { path: 'signup', lazy: page(() => import('../pages/AuthPage/AuthPage')) },
        ],
      },
      {
        path: 'chat',
        middleware: [requireAuth],
        loader: chatLoader,
        shouldRevalidate: keepChatData,
        lazy: page(() => import('../pages/ChatPage/ChatPage')),
        children: [
          { index: true, lazy: page(() => import('../pages/ChatHomePage/ChatHomePage')) },
          { path: ':channelId', lazy: page(() => import('../pages/ChannelPage/ChannelPage')) },
        ],
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
];
