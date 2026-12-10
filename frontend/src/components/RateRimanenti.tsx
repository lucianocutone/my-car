import {
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import dayjs from 'dayjs';
import type { VeicoloMeta } from '../types';
import { rateRimanenti } from '../utils/finanziamento';

const euro = (n: number) => n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });

export default function RateRimanenti({ meta }: { meta: VeicoloMeta }) {
  const rate = rateRimanenti(meta);
  if (!rate) return null;

  const importo = meta.acquisto_importo_rata;

  return (
    <Card variant="outlined" data-testid="rate-rimanenti">
      <CardContent>
        <Typography variant="subtitle1" data-testid="rate-riepilogo">
          {rate.length === 0
            ? 'Finanziamento concluso'
            : `Rate rimanenti: ${rate.length} di ${meta.acquisto_numero_rate}`}
        </Typography>
        {rate.length > 0 && (
          <>
            {importo > 0 && (
              <Typography color="text.secondary" data-testid="rate-residuo">
                Importo residuo: {euro(rate.length * importo)}
              </Typography>
            )}
            <TableContainer sx={{ maxHeight: 300, mt: 1 }}>
              <Table size="small" stickyHeader aria-label="Rate rimanenti">
                <TableHead>
                  <TableRow>
                    <TableCell>Rata</TableCell>
                    <TableCell>Scadenza</TableCell>
                    {importo > 0 && <TableCell align="right">Importo</TableCell>}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rate.map((r) => (
                    <TableRow key={r.numero} data-testid="rata">
                      <TableCell>{r.numero}</TableCell>
                      <TableCell>{dayjs(r.data).format('DD/MM/YYYY')}</TableCell>
                      {importo > 0 && <TableCell align="right">{euro(importo)}</TableCell>}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        )}
      </CardContent>
    </Card>
  );
}
