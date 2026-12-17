import { useState } from 'react';
import Button from '@mui/material/Button';
import { parseSiriEtXml } from '../util/parseSiriEtXml.tsx';
import { useCreateOrUpdateExtrajourney } from '../hooks/useCreateOrUpdateExtrajourney.tsx';
import { isClientError } from '../../../shared/error-message/userFacingMessage.tsx';

interface Props {
  adminCodespaces: string[];
  // Ids of the saved trips, and one message per trip (or file) that failed.
  onDone: (savedTripIds: string[], errors: string[]) => void;
}

// Creates or updates the trips in a SIRI ET XML file, keyed on their EstimatedVehicleJourneyCode.
export default function UploadSiriEtButton({ adminCodespaces, onDone }: Props) {
  const createOrUpdateExtrajourney = useCreateOrUpdateExtrajourney();
  const [uploading, setUploading] = useState(false);

  const upload = async (file: File) => {
    setUploading(true);
    const savedTripIds: string[] = [];
    const errors: string[] = [];
    try {
      for (const trip of parseSiriEtXml(await file.text())) {
        const { estimatedVehicleJourneyCode: code, dataSource } = trip.estimatedVehicleJourney;
        if (!adminCodespaces.includes(dataSource)) {
          errors.push(`${code}: you can't write to the codespace in DataSource, '${dataSource}'.`);
          continue;
        }
        const { data, error } = await createOrUpdateExtrajourney(trip);
        if (error) {
          errors.push(`${code}: ${isClientError(error) ? error.message : 'could not be saved.'}`);
        } else if (data) {
          savedTripIds.push(data);
        }
      }
    } catch (err) {
      errors.push(`${file.name}: ${err instanceof Error ? err.message : String(err)}`);
    }
    setUploading(false);
    onDone(savedTripIds, errors);
  };

  return (
    <Button variant="contained" size="small" component="label" disabled={uploading}>
      {uploading ? 'Uploading…' : 'Upload SIRI ET XML'}
      <input
        hidden
        type="file"
        accept=".xml,text/xml,application/xml"
        onChange={event => {
          const file = event.target.files?.[0];
          // Cleared so that picking the same file again uploads it again.
          event.target.value = '';
          if (file) void upload(file);
        }}
      />
    </Button>
  );
}
