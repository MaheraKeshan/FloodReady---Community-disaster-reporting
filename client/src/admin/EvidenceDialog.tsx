import { useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import { getAdminEvidencePhoto, getAdminIncidentEvidence } from '../api';
import type { IncidentEvidence } from '../types';
import { Button } from './ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog';

function PrivatePhoto({
  incidentId,
  evidence,
  index,
}: {
  incidentId: string;
  evidence: IncidentEvidence;
  index: number;
}) {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    getAdminEvidencePhoto(incidentId, evidence.id)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [evidence.id, incidentId]);

  if (failed)
    return (
      <p role="alert" className="text-destructive text-sm">
        This photo could not be loaded.
      </p>
    );
  if (!url)
    return <div aria-busy="true" className="bg-muted aspect-video animate-pulse rounded-lg" />;
  return (
    <img
      src={url}
      alt={`Evidence photo ${index + 1}`}
      className="max-h-[60vh] w-full rounded-lg object-contain"
    />
  );
}

export default function EvidenceDialog({
  incidentId,
  count,
}: {
  incidentId: string;
  count: number;
}) {
  const [open, setOpen] = useState(false);
  const [photos, setPhotos] = useState<IncidentEvidence[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setError(false);
    getAdminIncidentEvidence(incidentId)
      .then((items) => active && setPhotos(items))
      .catch(() => active && setError(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [open, incidentId]);

  if (count < 1) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="xs" className="mt-1.5" />}>
        <Eye /> Photos ({count})
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Evidence photos</DialogTitle>
          <DialogDescription>Private to moderators. Never shown on public pages.</DialogDescription>
        </DialogHeader>
        {loading ? (
          <p className="text-muted-foreground">Loading photos…</p>
        ) : error ? (
          <p role="alert" className="text-destructive">
            Photos could not be loaded. Try again.
          </p>
        ) : photos.length === 0 ? (
          <p className="text-muted-foreground">No photos are attached.</p>
        ) : (
          <div className="grid max-h-[70vh] gap-3 overflow-y-auto">
            {photos.map((photo, index) => (
              <PrivatePhoto key={photo.id} incidentId={incidentId} evidence={photo} index={index} />
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
