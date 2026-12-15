import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'

export function ReportDialog({ open, onClose, itemType, itemTitle }: {
  open: boolean
  onClose: () => void
  itemType: string
  itemTitle: string
}) {
  return <Modal open={open} onClose={onClose} title="Reporting unavailable" description={`${itemType}: ${itemTitle}`} footer={<Button onClick={onClose}>Close</Button>}>
    <p>Reporting is not available yet, so nothing has been sent.</p>
  </Modal>
}
