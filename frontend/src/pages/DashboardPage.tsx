import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import dayjs from 'dayjs';
import InterventoDialog from '../components/InterventoDialog';
import { useData } from '../context/DataContext';
import { useDeadlines } from '../hooks/useDeadlines';
import { TIPO_LABELS } from '../types';
import type { DeadlineStatus } from '../utils/deadlines';

const STATUS: Record<
  DeadlineStatus,
  { label: string; color: 'success' | 'warning' | 'error' | 'default' }
> = {
  ok: { label: 'OK', color: 'success' },
  warning: { label: 'In scadenza', color: 'warning' },
  expired: { label: 'Scaduto', color: 'error' },
  unknown: { label: 'Nessun dato', color: 'default' },
};

export default function DashboardPage() {
  const { veicolo, manutenzioni, loading, error, reload } = useData();
  const deadlines = useDeadlines();
  const [open, setOpen] = useState(false);

  if (loading) return <CircularProgress aria-label="Caricamento" />;
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!veicolo) {
    return (
      <Alert
        severity="info"
        action={
          <Button component={RouterLink} to="/veicolo" color="inherit">
            Aggiungi veicolo
          </Button>
        }
      >
        Nessun veicolo registrato.
      </Alert>
    );
  }

  const total = manutenzioni.reduce((s, m) => s + (Number(m.meta.costo) || 0), 0);

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 2,
          gap: 1,
          flexWrap: 'wrap',
        }}
      >
        <Box>
          <Typography variant="h5" data-testid="vehicle-title">
            {veicolo.meta.modello} · {veicolo.meta.targa}
          </Typography>
          <Typography color="text.secondary">
            {veicolo.meta.km_attuali.toLocaleString('it-IT')} km · Anno {veicolo.meta.anno}
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setOpen(true)}
          data-testid="add-intervento"
        >
          Nuovo intervento
        </Button>
      </Box>

      <Grid container spacing={2}>
        {deadlines.map((d) => (
          <Grid item xs={12} md={4} key={d.tipo}>
            <Card data-testid={`deadline-${d.tipo}`}>
              <CardContent>
                <Box
                  sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <Typography variant="h6">{TIPO_LABELS[d.tipo]}</Typography>
                  <Chip
                    size="small"
                    label={STATUS[d.status].label}
                    color={STATUS[d.status].color}
                    data-testid={`status-${d.tipo}`}
                  />
                </Box>
                {d.dueDate && (
                  <Typography sx={{ mt: 1 }}>
                    Scadenza: {dayjs(d.dueDate).format('DD/MM/YYYY')}
                  </Typography>
                )}
                {d.dueKm !== null && (
                  <Typography>A: {d.dueKm.toLocaleString('it-IT')} km</Typography>
                )}
                <Typography variant="body2" color="text.secondary">
                  {d.detail}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography color="text.secondary">Spesa totale registrata</Typography>
              <Typography variant="h5" data-testid="total-cost">
                {total.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <InterventoDialog
        open={open}
        veicoloId={veicolo.id}
        currentKm={veicolo.meta.km_attuali}
        onClose={() => setOpen(false)}
        onSaved={() => void reload()}
      />
    </Box>
  );
}
