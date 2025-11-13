"use client";

import { useState } from 'react';
import { MinusCircle, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface QuantitySelectorProps {
  onQuantityChange: (quantity: number) => void;
  initialQuantity?: number;
}

export function QuantitySelector({ onQuantityChange, initialQuantity = 0 }: QuantitySelectorProps) {
  const [quantity, setQuantity] = useState(initialQuantity);

  const handleIncrement = () => {
    const newQuantity = quantity + 1;
    setQuantity(newQuantity);
    onQuantityChange(newQuantity);
  };

  const handleDecrement = () => {
    if (quantity > 0) {
      const newQuantity = quantity - 1;
      setQuantity(newQuantity);
      onQuantityChange(newQuantity);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Button variant="ghost" size="icon" onClick={handleDecrement} disabled={quantity === 0}>
        <MinusCircle className="h-6 w-6 text-muted-foreground" />
      </Button>
      <Input
        type="text"
        value={quantity}
        readOnly
        className="w-12 h-9 text-center"
      />
      <Button variant="ghost" size="icon" onClick={handleIncrement}>
        <PlusCircle className="h-6 w-6 text-primary" />
      </Button>
    </div>
  );
}
