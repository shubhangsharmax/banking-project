import { cn } from '../../lib/cn.js';

export default function Skeleton({ className }) {
  return <div className={cn('skeleton', className)} aria-hidden="true" />;
}
