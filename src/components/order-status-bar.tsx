import { cn } from "@/lib/utils";
import { CheckCircle2 } from "lucide-react";

type Status = 'Placed' | 'In Progress' | 'Out for Delivery' | 'Delivered';

const statuses: Status[] = ['Placed', 'In Progress', 'Out for Delivery', 'Delivered'];

interface OrderStatusBarProps {
  currentStatus: Status;
}

export function OrderStatusBar({ currentStatus }: OrderStatusBarProps) {
  const currentIndex = statuses.indexOf(currentStatus);

  return (
    <div className="w-full">
      <div className="flex justify-between items-center">
        {statuses.map((status, index) => (
          <div key={status} className="flex-1 text-center">
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors duration-500",
                  index <= currentIndex
                    ? "bg-primary border-primary text-primary-foreground"
                    : "bg-secondary border-border"
                )}
              >
                {index < currentIndex ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <div className={cn(
                    "w-3 h-3 rounded-full transition-colors duration-500",
                    index === currentIndex ? "bg-primary" : "bg-muted-foreground/50"
                  )}></div>
                )}
              </div>
              <p
                className={cn(
                  "text-xs sm:text-sm mt-2 font-medium transition-colors duration-500",
                  index <= currentIndex ? "text-primary" : "text-muted-foreground"
                )}
              >
                {status}
              </p>
            </div>
            {index < statuses.length - 1 && (
              <div className="absolute top-4 left-1/2 w-full h-0.5 -translate-x-1/2 -z-10">
                 <div className={cn(
                     "h-full w-full",
                     index < currentIndex ? "bg-primary" : "bg-border"
                 )}></div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
