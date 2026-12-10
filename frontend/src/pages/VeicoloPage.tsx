import { useEffect, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import { useData } from '../context/DataContext';
import { errorMessage } from '../services/api';
import { saveVeicolo } from '../services/vehicleService';
import type { VeicoloMeta } from '../types';

const EMPTY: VeicoloMeta = {
  targa: '',
  modello: '',
  anno: new Date().getFullYear(),
  km_attuali: 0,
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
    try {
      const saved = await saveVeicolo(form, editing ? veicolo.id : undefined);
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
