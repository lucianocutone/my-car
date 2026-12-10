import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import dayjs from 'dayjs';
import InterventoDialog from '../components/InterventoDialog';
import { useData } from '../context/DataContext';
import { errorMessage } from '../services/api';
import { deleteManutenzione } from '../services/maintenanceService';
import { TIPO_LABELS } from '../types';
import type { Manutenzione, TipoIntervento } from '../types';

export default function StoricoPage() {
  const { veicolo, manutenzioni, loading, error, reload } = useData();
  const [tipo, setTipo] = useState<TipoIntervento | ''>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [editing, setEditing] = useState<Manutenzione | undefined>();
  const [toDelete, setToDelete] = useState<Manutenzione | undefined>();
  const [actionError, setActionError] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      manutenzioni
        .filter((m) => !tipo || m.meta.tipo_intervento === tipo)
        .filter((m) => !from || m.meta.data_intervento >= from)
        .filter((m) => !to || m.meta.data_intervento <= to)
        .sort((a, b) => b.meta.data_intervento.localeCompare(a.meta.data_intervento)),
    [manutenzioni, tipo, from, to],
  );
  const total = rows.reduce((s, m) => s + (Number(m.meta.costo) || 0), 0);

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteManutenzione(toDelete.id);
      setToDelete(undefined);
      await reload();
    } catch (e) {
      setActionError(errorMessage(e));
      setToDelete(undefined);
    }
  };

  if (loading) return <CircularProgress aria-label="Caricamento" />;
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!veicolo) return <Alert severity="info">Nessun veicolo registrato.</Alert>;

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Storico interventi
      </Typography>
      {actionError && (
        <Alert severity="error" onClose={() => setActionError(null)} sx={{ mb: 2 }}>
          {actionError}
        </Alert>
      )}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
        <TextField
          select
          size="small"
          label="Tipo"
          value={tipo}
          onChange={(e) => setTipo(e.target.value as TipoIntervento | '')}
          sx={{ minWidth: 200 }}
          SelectProps={{ SelectDisplayProps: { 'data-testid': 'filter-tipo' } as object }}
        >
          <MenuItem value="">Tutti</MenuItem>
          {(Object.keys(TIPO_LABELS) as TipoIntervento[]).map((t) => (
            <MenuItem key={t} value={t} data-testid={`filter-option-${t}`}>
              {TIPO_LABELS[t]}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          size="small"
          type="date"
          label="Dal"
          InputLabelProps={{ shrink: true }}
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
        <TextField
          size="small"
          type="date"
          label="Al"
          InputLabelProps={{ shrink: true }}
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
      </Stack>

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Data</TableCell>
              <TableCell>Tipo</TableCell>
              <TableCell align="right">Km</TableCell>
              <TableCell align="right">Costo</TableCell>
              <TableCell>Note</TableCell>
              <TableCell align="right">Azioni</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  Nessun intervento trovato
                </TableCell>
              </TableRow>
            )}
            {rows.map((m) => (
              <TableRow key={m.id} data-testid="row">
                <TableCell>{dayjs(m.meta.data_intervento).format('DD/MM/YYYY')}</TableCell>
                <TableCell>
                  <Chip size="small" label={TIPO_LABELS[m.meta.tipo_intervento]} />
                </TableCell>
                <TableCell align="right">{Number(m.meta.km).toLocaleString('it-IT')}</TableCell>
                <TableCell align="right">
                  {Number(m.meta.costo).toLocaleString('it-IT', {
                    style: 'currency',
                    currency: 'EUR',
                  })}
                </TableCell>
                <TableCell sx={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {m.meta.note}
                </TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  <IconButton aria-label="Modifica" onClick={() => setEditing(m)}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                  <IconButton
                    aria-label="Elimina"
                    onClick={() => setToDelete(m)}
                    data-testid="delete"
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography sx={{ mt: 2 }} variant="h6">
        Totale costi:{' '}
        <span data-testid="total-cost">
          {total.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })}
        </span>
      </Typography>

      <InterventoDialog
        open={Boolean(editing)}
        initial={editing}
        veicoloId={veicolo.id}
        currentKm={veicolo.meta.km_attuali}
        onClose={() => setEditing(undefined)}
        onSaved={() => void reload()}
      />

      <Dialog open={Boolean(toDelete)} onClose={() => setToDelete(undefined)}>
        <DialogTitle>Eliminare l&apos;intervento?</DialogTitle>
        <DialogContent>
          <DialogContentText>L&apos;operazione non è reversibile.</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setToDelete(undefined)}>Annulla</Button>
          <Button color="error" onClick={() => void confirmDelete()} data-testid="confirm-delete">
            Elimina
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
