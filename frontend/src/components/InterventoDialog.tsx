import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import { errorMessage } from '../services/api';
import { saveManutenzione } from '../services/maintenanceService';
import { TIPO_LABELS } from '../types';
import type { Manutenzione, ManutenzioneMeta, TipoIntervento } from '../types';

interface Props {
  open: boolean;
  veicoloId: number;
  currentKm: number;
  initial?: Manutenzione;
  onClose: () => void;
  onSaved: () => void;
}

const EMPTY: ManutenzioneMeta = {
  tipo_intervento: 'tagliando',
  data_intervento: dayjs().format('YYYY-MM-DD'),
  km: 0,
  costo: 0,
  data_prossima_scadenza: '',
  km_prossima_scadenza: 0,
  veicolo_id: 0,
  note: '',
  gomme_tipo: 'estive',
  gomme_marca_modello: '',
  gomme_inversione_equilibratura: false,
  revisione_esito: 'regolare',
  tagliando_lavori: '',
  officina: '',
  descrizione_intervento: '',
  ricambi_sostituiti: '',
  ricevuta_url: '',
};

const toDayjs = (v: string): Dayjs | null => (v ? dayjs(v) : null);
const fromDayjs = (d: Dayjs | null): string => (d && d.isValid() ? d.format('YYYY-MM-DD') : '');

export default function InterventoDialog({
  open,
  veicoloId,
  currentKm,
  initial,
  onClose,
  onSaved,
}: Props) {
  const [form, setForm] = useState<ManutenzioneMeta>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      initial
        ? { ...EMPTY, ...initial.meta }
        : {
            ...EMPTY,
            veicolo_id: veicoloId,
            km: currentKm,
            data_intervento: dayjs().format('YYYY-MM-DD'),
          },
    );
  }, [open, initial, veicoloId, currentKm]);

  const set = <K extends keyof ManutenzioneMeta>(key: K, value: ManutenzioneMeta[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const onDateChange = (d: Dayjs | null) => {
    setForm((f) => {
      const next = { ...f, data_intervento: fromDayjs(d) };
      if (f.tipo_intervento === 'revisione' && d && d.isValid()) {
        next.data_prossima_scadenza = d.add(2, 'year').format('YYYY-MM-DD');
      }
      return next;
    });
  };

  const onTipoChange = (tipo: TipoIntervento) => {
    setForm((f) => ({
      ...f,
      tipo_intervento: tipo,
      data_prossima_scadenza:
        tipo === 'revisione' && f.data_intervento
          ? dayjs(f.data_intervento).add(2, 'year').format('YYYY-MM-DD')
          : f.data_prossima_scadenza,
    }));
  };

  const submit = async () => {
    if (!form.data_intervento) {
      setError('La data è obbligatoria.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const title = `${TIPO_LABELS[form.tipo_intervento]} ${form.data_intervento}`;
      await saveManutenzione({ ...form, veicolo_id: veicoloId }, title, initial?.id);
      onSaved();
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const tipo = form.tipo_intervento;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{initial ? 'Modifica intervento' : 'Nuovo intervento'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            select
            label="Tipo"
            value={tipo}
            onChange={(e) => onTipoChange(e.target.value as TipoIntervento)}
            inputProps={{ 'data-testid': 'field-tipo' }}
            SelectProps={{ SelectDisplayProps: { 'data-testid': 'select-tipo' } as object }}
          >
            {(Object.keys(TIPO_LABELS) as TipoIntervento[]).map((t) => (
              <MenuItem key={t} value={t} data-testid={`tipo-${t}`}>
                {TIPO_LABELS[t]}
              </MenuItem>
            ))}
          </TextField>

          <DatePicker
            label="Data intervento"
            format="DD/MM/YYYY"
            value={toDayjs(form.data_intervento)}
            onChange={onDateChange}
            slotProps={{ textField: { inputProps: { 'data-testid': 'field-data' } } }}
          />
          <TextField
            label="Chilometraggio"
            type="number"
            value={form.km || ''}
            onChange={(e) => set('km', Number(e.target.value))}
            inputProps={{ min: 0, 'data-testid': 'field-km' }}
          />
          <TextField
            label="Costo (€)"
            type="number"
            value={form.costo || ''}
            onChange={(e) => set('costo', Number(e.target.value))}
            inputProps={{ min: 0, step: '0.01', 'data-testid': 'field-costo' }}
          />

          {tipo === 'gomme' && (
            <>
              <TextField
                select
                label="Tipo pneumatici"
                value={form.gomme_tipo || 'estive'}
                onChange={(e) =>
                  set('gomme_tipo', e.target.value as ManutenzioneMeta['gomme_tipo'])
                }
              >
                <MenuItem value="estive">Estive</MenuItem>
                <MenuItem value="invernali">Invernali</MenuItem>
                <MenuItem value="4stagioni">4 stagioni</MenuItem>
              </TextField>
              <TextField
                label="Marca / modello"
                value={form.gomme_marca_modello}
                onChange={(e) => set('gomme_marca_modello', e.target.value)}
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={form.gomme_inversione_equilibratura}
                    onChange={(e) => set('gomme_inversione_equilibratura', e.target.checked)}
                  />
                }
                label="Inversione / equilibratura"
              />
            </>
          )}

          {tipo === 'revisione' && (
            <TextField
              select
              label="Esito"
              value={form.revisione_esito || 'regolare'}
              onChange={(e) =>
                set('revisione_esito', e.target.value as ManutenzioneMeta['revisione_esito'])
              }
            >
              <MenuItem value="regolare">Regolare</MenuItem>
              <MenuItem value="ripetere">Da ripetere</MenuItem>
              <MenuItem value="sospeso">Sospeso</MenuItem>
            </TextField>
          )}

          {tipo === 'tagliando' && (
            <>
              <TextField
                label="Lavori eseguiti"
                multiline
                minRows={2}
                value={form.tagliando_lavori}
                onChange={(e) => set('tagliando_lavori', e.target.value)}
                placeholder="Cambio olio, filtro olio, filtro aria…"
              />
              <TextField
                label="Prossimo tagliando (km)"
                type="number"
                value={form.km_prossima_scadenza || ''}
                onChange={(e) => set('km_prossima_scadenza', Number(e.target.value))}
                inputProps={{ min: 0 }}
              />
            </>
          )}

          {(tipo === 'tagliando' || tipo === 'straordinaria') && (
            <TextField
              label="Officina"
              value={form.officina}
              onChange={(e) => set('officina', e.target.value)}
            />
          )}

          {tipo === 'straordinaria' && (
            <>
              <TextField
                label="Descrizione guasto / intervento"
                multiline
                minRows={2}
                value={form.descrizione_intervento}
                onChange={(e) => set('descrizione_intervento', e.target.value)}
              />
              <TextField
                label="Ricambi sostituiti"
                value={form.ricambi_sostituiti}
                onChange={(e) => set('ricambi_sostituiti', e.target.value)}
              />
              <TextField
                label="URL ricevuta (opzionale)"
                type="url"
                value={form.ricevuta_url}
                onChange={(e) => set('ricevuta_url', e.target.value)}
              />
            </>
          )}

          {tipo !== 'straordinaria' && (
            <DatePicker
              label={tipo === 'revisione' ? 'Prossima revisione' : 'Prossima scadenza (data)'}
              format="DD/MM/YYYY"
              value={toDayjs(form.data_prossima_scadenza)}
              onChange={(d) => set('data_prossima_scadenza', fromDayjs(d))}
            />
          )}

          <TextField
            label="Note"
            multiline
            minRows={2}
            value={form.note}
            onChange={(e) => set('note', e.target.value)}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Annulla</Button>
        <Button
          variant="contained"
          onClick={() => void submit()}
          disabled={saving}
          data-testid="save"
        >
          Salva
        </Button>
      </DialogActions>
    </Dialog>
  );
}
