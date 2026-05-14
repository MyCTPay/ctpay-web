import { Routes, Route } from 'react-router-dom';
import { AdminApp } from '@/admin/AdminApp';
import { AppRoutes } from '@/app/AppRoutes';

function App() {
  return (
    <Routes>
      {/* CTPay platform admin portal — /admin/* */}
      <Route path="/admin/*" element={<AdminApp />} />

      {/* Restaurant admin portal — everything else */}
      <Route path="/*" element={<AppRoutes />} />
    </Routes>
  );
}

export default App;
