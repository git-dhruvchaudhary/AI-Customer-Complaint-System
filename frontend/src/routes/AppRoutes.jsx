import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { Login } from '../pages/Login';
import { Dashboard } from '../pages/Dashboard';
import { ComplaintIntake } from '../pages/ComplaintIntake';
import { ComplaintReview } from '../pages/ComplaintReview';
import { ComplaintList } from '../pages/ComplaintList';
import { Settings } from '../pages/Settings';
import { ProtectedRoute } from './ProtectedRoute';

export const AppRoutes = () => {
  return (
    <Routes>
      
      <Route path="/login" element={<Login />} />
      
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/intake" replace />} />
        <Route path="intake" element={<ComplaintIntake />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="review" element={<Navigate to="/intake" replace />} />
        <Route path="complaints" element={<Navigate to="/dashboard" replace />} />
        <Route path="settings" element={<Navigate to="/dashboard" replace />} />
      </Route>

      <Route path="*" element={<Navigate to="/intake" replace />} />
    </Routes>
  );
};
