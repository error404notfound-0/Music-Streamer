import { lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { PageLoader } from '../components/ui';
import MainLayout from '../layouts/MainLayout';
import AuthLayout from '../layouts/AuthLayout';
import AdminLayout from '../layouts/AdminLayout';

/* Every page is code-split; the layouts render them inside <Suspense>. */
const Landing = lazy(() => import('../pages/Landing'));
const Login = lazy(() => import('../pages/auth/Login'));
const Register = lazy(() => import('../pages/auth/Register'));
const ForgotPassword = lazy(() => import('../pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('../pages/auth/ResetPassword'));

const Home = lazy(() => import('../pages/Home'));
const Browse = lazy(() => import('../pages/Browse'));
const Search = lazy(() => import('../pages/Search'));
const ArtistPage = lazy(() => import('../pages/ArtistPage'));
const AlbumPage = lazy(() => import('../pages/AlbumPage'));
const PlaylistPage = lazy(() => import('../pages/PlaylistPage'));
const Library = lazy(() => import('../pages/Library'));
const Profile = lazy(() => import('../pages/Profile'));
const Premium = lazy(() => import('../pages/Premium'));
const Settings = lazy(() => import('../pages/Settings'));
const NotFound = lazy(() => import('../pages/NotFound'));

const AdminDashboard = lazy(() => import('../pages/admin/Dashboard'));
const AdminSongs = lazy(() => import('../pages/admin/ManageSongs'));
const AdminArtists = lazy(() => import('../pages/admin/ManageArtists'));
const AdminAlbums = lazy(() => import('../pages/admin/ManageAlbums'));
const AdminGenres = lazy(() => import('../pages/admin/ManageGenres'));
const AdminUsers = lazy(() => import('../pages/admin/ManageUsers'));

/** Requires a session; remembers where the user was headed. */
const RequireAuth = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuthStore();
  const location = useLocation();

  if (isLoading) return <PageLoader />;
  if (!isAuthenticated()) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
};

/** Requires the admin role. Non-admins are bounced to the app, not the login page. */
const RequireAdmin = ({ children }) => {
  const { isAuthenticated, isAdmin, isLoading } = useAuthStore();

  if (isLoading) return <PageLoader />;
  if (!isAuthenticated()) return <Navigate to="/login" replace />;
  if (!isAdmin()) return <Navigate to="/home" replace />;
  return children;
};

/** Keeps logged-in users off the login/register screens. */
const RedirectIfAuthed = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuthStore();
  if (isLoading) return <PageLoader />;
  return isAuthenticated() ? <Navigate to="/home" replace /> : children;
};

const AppRoutes = () => (
  <Routes>
    {/* Public landing */}
    <Route path="/" element={<Landing />} />

    {/* Auth */}
    <Route element={<AuthLayout />}>
      <Route path="/login" element={<RedirectIfAuthed><Login /></RedirectIfAuthed>} />
      <Route path="/register" element={<RedirectIfAuthed><Register /></RedirectIfAuthed>} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
    </Route>

    {/* App */}
    <Route element={<RequireAuth><MainLayout /></RequireAuth>}>
      <Route path="/home" element={<Home />} />
      <Route path="/browse" element={<Browse />} />
      <Route path="/search" element={<Search />} />
      <Route path="/artist/:id" element={<ArtistPage />} />
      <Route path="/album/:id" element={<AlbumPage />} />
      <Route path="/playlist/:id" element={<PlaylistPage />} />
      <Route path="/library/:tab?" element={<Library />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/premium" element={<Premium />} />
      <Route path="/settings" element={<Settings />} />
    </Route>

    {/* Admin */}
    <Route element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/admin/songs" element={<AdminSongs />} />
      <Route path="/admin/artists" element={<AdminArtists />} />
      <Route path="/admin/albums" element={<AdminAlbums />} />
      <Route path="/admin/genres" element={<AdminGenres />} />
      <Route path="/admin/users" element={<AdminUsers />} />
    </Route>

    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default AppRoutes;
