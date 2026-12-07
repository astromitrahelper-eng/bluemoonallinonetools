/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './pages/HomePage';
import { AllToolsPage, CategoriesPage, CategoryPage, ToolPage } from './pages/CatalogPages';
import { AboutPage, ContactPage, FaqPage, HelpCenterPage } from './pages/InfoPages';
import { ForgotPasswordPage, LoginPage, RegisterPage } from './pages/AuthPages';
import { FavoritesPage, RecentToolsPage, UserDashboardPage, UserProfilePage } from './pages/DashboardPages';
import {
  CookiePolicyPage,
  DisclaimerPage,
  NotFoundPage,
  PrivacyPolicyPage,
  RefundPolicyPage,
  TermsPage,
} from './pages/LegalPages';
import { AdminPage } from './pages/AdminPage';

function AppRoutes() {
  const { path } = useApp();
  const clean = path === '/' ? '/' : path.replace(/\/+$/, '');

  if (clean === '/') return <HomePage />;
  if (clean === '/about') return <AboutPage />;
  if (clean === '/tools') return <AllToolsPage />;
  if (clean === '/categories') return <CategoriesPage />;
  if (clean.startsWith('/category/')) {
    return <CategoryPage categorySlug={clean.replace('/category/', '')} />;
  }
  if (clean.startsWith('/tool/')) {
    return <ToolPage toolSlug={clean.replace('/tool/', '')} />;
  }
  if (clean === '/contact') return <ContactPage />;
  if (clean === '/faq') return <FaqPage />;
  if (clean === '/help') return <HelpCenterPage />;
  if (clean === '/dashboard') return <UserDashboardPage />;
  if (clean === '/profile') return <UserProfilePage />;
  if (clean === '/favorites') return <FavoritesPage />;
  if (clean === '/recent') return <RecentToolsPage />;
  if (clean === '/login') return <LoginPage />;
  if (clean === '/register') return <RegisterPage />;
  if (clean === '/forgot-password') return <ForgotPasswordPage />;
  if (clean === '/privacy-policy') return <PrivacyPolicyPage />;
  if (clean === '/terms-and-conditions') return <TermsPage />;
  if (clean === '/disclaimer') return <DisclaimerPage />;
  if (clean === '/cookie-policy') return <CookiePolicyPage />;
  if (clean === '/refund-policy') return <RefundPolicyPage />;
  if (clean === '/admin') return <AdminPage />;

  return <NotFoundPage />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <Layout>
          <AppRoutes />
        </Layout>
      </AppProvider>
    </ErrorBoundary>
  );
}
