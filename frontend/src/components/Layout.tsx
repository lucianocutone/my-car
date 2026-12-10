import DashboardIcon from '@mui/icons-material/Dashboard';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import HistoryIcon from '@mui/icons-material/History';
import MenuIcon from '@mui/icons-material/Menu';
import {
  AppBar,
  Box,
  Button,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Select,
  Toolbar,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DataProvider, useData } from '../context/DataContext';

const DRAWER_WIDTH = 230;

const links = [
  { to: '/', label: 'Dashboard', icon: <DashboardIcon /> },
  { to: '/storico', label: 'Storico', icon: <HistoryIcon /> },
  { to: '/veicolo', label: 'Veicolo', icon: <DirectionsCarIcon /> },
];

function VehicleSelect() {
  const { veicoli, veicolo, selectVeicolo } = useData();
  if (veicoli.length < 2 || !veicolo) return null;
  return (
    <Select
      size="small"
      value={veicolo.id}
      onChange={(e) => selectVeicolo(Number(e.target.value))}
      sx={{ color: 'inherit', mr: 2, '.MuiSvgIcon-root': { color: 'inherit' } }}
      inputProps={{ 'aria-label': 'Veicolo', 'data-testid': 'vehicle-select' }}
    >
      {veicoli.map((v) => (
        <MenuItem key={v.id} value={v.id}>
          {v.meta.targa}
        </MenuItem>
      ))}
    </Select>
  );
}

function Shell() {
  const { logout, session } = useAuth();
  const [open, setOpen] = useState(false);

  const nav = (
    <List>
      {links.map((l) => (
        <ListItemButton
          key={l.to}
          component={NavLink}
          to={l.to}
          end={l.to === '/'}
          onClick={() => setOpen(false)}
          sx={{ '&.active': { bgcolor: 'action.selected' } }}
        >
          <ListItemIcon>{l.icon}</ListItemIcon>
          <ListItemText primary={l.label} />
        </ListItemButton>
      ))}
    </List>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            aria-label="Apri menu"
            onClick={() => setOpen(true)}
            sx={{ mr: 1, display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            My Car
          </Typography>
          <VehicleSelect />
          <Typography variant="body2" sx={{ mr: 2, display: { xs: 'none', sm: 'block' } }}>
            {session?.data.displayName}
          </Typography>
          <Button color="inherit" onClick={logout} data-testid="logout">
            Esci
          </Button>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="temporary"
        open={open}
        onClose={() => setOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': { width: DRAWER_WIDTH } }}
      >
        <Toolbar />
        {nav}
      </Drawer>
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', md: 'block' },
          width: DRAWER_WIDTH,
          '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
        }}
      >
        <Toolbar />
        {nav}
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, p: { xs: 2, md: 3 }, minWidth: 0 }}>
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
}

export default function Layout() {
  return (
    <DataProvider>
      <Shell />
    </DataProvider>
  );
}
