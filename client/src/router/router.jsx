import { createBrowserRouter } from 'react-router';
import { routes } from './routes';

// Created once, outside React, as React Router recommends for data routers.
export const router = createBrowserRouter(routes);