import { cn } from '../../lib/cn.js';

export default function Card({ className, children, hover = false, ...props }) {
  return (
    <div className={cn('card', hover && 'card-hover', className)} {...props}>
      {children}
    </div>
  );
}
