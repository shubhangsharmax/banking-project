import { useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import Button from './ui/Button.jsx';
import { downloadStatement, getErrorMessage } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';

export default function StatementButtons({ filters = {}, size = 'md', className = '' }) {
  const [loading, setLoading] = useState(null);
  const toast = useToast();

  const handleDownload = async (format) => {
    setLoading(format);
    try {
      await downloadStatement(format, filters);
      toast.success(
        `${format.toUpperCase()} statement ready`,
        'Your download should begin automatically.',
      );
    } catch (error) {
      toast.error('Statement could not be generated', getErrorMessage(error));
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      <Button
        variant="secondary"
        size={size}
        icon={FileText}
        loading={loading === 'pdf'}
        onClick={() => handleDownload('pdf')}
      >
        PDF statement
      </Button>
      <Button
        variant="secondary"
        size={size}
        icon={FileSpreadsheet}
        loading={loading === 'csv'}
        onClick={() => handleDownload('csv')}
      >
        CSV export
      </Button>
    </div>
  );
}
