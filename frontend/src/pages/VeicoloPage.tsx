import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import RateRimanenti from '../components/RateRimanenti';
import { useData } from '../context/DataContext';
import { errorMessage } from '../services/api';
import { saveVeicolo } from '../services/vehicleService';
import type { VeicoloMeta } from '../types';
import { fromDayjs, toDayjs } from '../utils/dates';
import { MAX_RATE } from '../utils/finanziamento';

const EMPTY: VeicoloMeta = {
  targa: '',
  modello: '',
  anno: new Date().getFullYear(),
  km_attuali: 0,
  acquisto_data: '',
  acquisto_prezzo: 0,
  acquisto_finanziamento: false,
  acquisto_numero_rate: 0,
  acquisto_importo_rata: 0,
  acquisto_data_prima_rata: '',
};

export default function VeicoloPage() {
  const { veicolo, loading, reload, selectVeicolo } = useData();
  const [form, setForm] = useState<VeicoloMeta>(EMPTY);
  const [isNew, setIsNew] = useState(false);
  const [message, setMessage] = useState<{ severity: 'success' | 'error'; text: string } | null>(
    null,
  );

  useEffect(() => {
    if (!isNew) setForm(veicolo ? { ...EMPTY, ...veicolo.meta } : EMPTY);
  }, [veicolo, isNew]);

  if (loading) return <CircularProgress aria-label="Caricamento" />;

  const editing = veicolo && !isNew;

  const onSave = async () => {
    if (!form.targa.trim() || !form.modello.trim()) {
      setMessage({ severity: 'error', text: 'Targa e modello sono obbligatori.' });
      return;
    }
    if (form.acquisto_prezzo < 0) {
      setMessage({ severity: 'error', text: 'Il prezzo di acquisto non può essere negativo.' });
      return;
    }
    if (form.acquisto_finanziamento) {
      const rate = form.acquisto_numero_rate;
      if (!Number.isInteger(rate) || rate < 1 || rate > MAX_RATE) {
        setMessage({
          severity: 'error',
          text: `Indicare il numero di rate del finanziamento (da 1 a ${MAX_RATE}).`,
        });
        return;
      }
      if (form.acquisto_importo_rata < 0) {
        setMessage({ severity: 'error', text: "L'importo della rata non può essere negativo." });
        return;
      }
    }
    try {
      const meta = form.acquisto_finanziamento
        ? form
        : {
            ...form,
            acquisto_numero_rate: 0,
            acquisto_importo_rata: 0,
            acquisto_data_prima_rata: '',
          };
      const saved = await saveVeicolo(meta, editing ? veicolo.id : undefined);
      setMessage({ severity: 'success', text: 'Veicolo salvato.' });
      setIsNew(false);
      await reload();
      selectVeicolo(saved.id);
    } catch (e) {
      setMessage({ severity: 'error', text: errorMessage(e) });
    }
  };

  return (
    <Box sx={{ maxWidth: 480 }}>
      <Typography variant="h5" gutterBottom>
        {editing ? 'Scheda veicolo' : 'Nuovo veicolo'}
      </Typography>
      <Stack spacing={2}>
        {message && <Alert severity={message.severity}>{message.text}</Alert>}
        <TextField
          label="Targa"
          value={form.targa}
          onChange={(e) => setForm({ ...form, targa: e.target.value.toUpperCase() })}
          inputProps={{ 'data-testid': 'targa' }}
        />
        <TextField
          label="Modello"
          value={form.modello}
          onChange={(e) => setForm({ ...form, modello: e.target.value })}
        />
        <TextField
          label="Anno"
          type="number"
          value={form.anno || ''}
          onChange={(e) => setForm({ ...form, anno: Number(e.target.value) })}
        />
        <TextField
          label="Chilometraggio attuale"
          type="number"
          value={form.km_attuali || ''}
          onChange={(e) => setForm({ ...form, km_attuali: Number(e.target.value) })}
          inputProps={{ min: 0 }}
        />
        <Typography variant="h6">Acquisto</Typography>
        <DatePicker
          label="Data di acquisto"
          format="DD/MM/YYYY"
          value={toDayjs(form.acquisto_data)}
          onChange={(d) => setForm({ ...form, acquisto_data: fromDayjs(d) })}
        />
        <TextField
          label="Prezzo di acquisto (€)"
          type="number"
          value={form.acquisto_prezzo || ''}
          onChange={(e) => setForm({ ...form, acquisto_prezzo: Number(e.target.value) })}
          inputProps={{ min: 0, step: '0.01', 'data-testid': 'acquisto-prezzo' }}
        />
        <FormControlLabel
          control={
            <Checkbox
              checked={form.acquisto_finanziamento}
              onChange={(e) => setForm({ ...form, acquisto_finanziamento: e.target.checked })}
              inputProps={{ 'data-testid': 'acquisto-finanziamento' } as object}
            />
          }
          label="Acquistata con finanziamento"
        />
        {form.acquisto_finanziamento && (
          <>
            <TextField
              label="Numero di rate"
              type="number"
              value={form.acquisto_numero_rate || ''}
              onChange={(e) => setForm({ ...form, acquisto_numero_rate: Number(e.target.value) })}
              inputProps={{
                min: 1,
                max: MAX_RATE,
                step: 1,
                'data-testid': 'acquisto-numero-rate',
              }}
            />
            <TextField
              label="Importo rata mensile (€)"
              type="number"
              value={form.acquisto_importo_rata || ''}
              onChange={(e) => setForm({ ...form, acquisto_importo_rata: Number(e.target.value) })}
              inputProps={{ min: 0, step: '0.01', 'data-testid': 'acquisto-importo-rata' }}
            />
            <DatePicker
              label="Data prima rata"
              format="DD/MM/YYYY"
              value={toDayjs(form.acquisto_data_prima_rata)}
              onChange={(d) => setForm({ ...form, acquisto_data_prima_rata: fromDayjs(d) })}
            />
            <RateRimanenti meta={form} />
          </>
        )}
        <Stack direction="row" spacing={2}>
          <Button variant="contained" onClick={() => void onSave()} data-testid="save-vehicle">
            Salva
          </Button>
          {editing && (
            <Button
              onClick={() => {
                setIsNew(true);
                setForm(EMPTY);
                setMessage(null);
              }}
            >
              Aggiungi altro veicolo
            </Button>
          )}
          {isNew && veicolo && <Button onClick={() => setIsNew(false)}>Annulla</Button>}
        </Stack>
      </Stack>
    </Box>
  );
}
