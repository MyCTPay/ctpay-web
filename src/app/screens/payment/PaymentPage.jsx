import { useState } from 'react';
import { Navbar } from '@/app/layout/navbar/Navbar';
import { Landing } from '@/app/screens/landing';
import { OrderSummary, TipSelect, PaymentMethod, Confirmation } from '@/app/screens/payment';
import { SplitChoice } from '@/app/screens/payment/splitChoice';

export function PaymentPage() {
  const [step, setStep] = useState(0);
  const [shareAmount, setShareAmount] = useState(0);
  const [tip, setTip] = useState(0);

  const total = shareAmount + tip;

  return (
    <>
      <Navbar />
      {step === 0 && <Landing      onNext={() => setStep(1)} />}
      {step === 1 && <OrderSummary onNext={() => setStep(2)} onBack={() => setStep(0)} />}
      {step === 2 && <SplitChoice  onNext={s => { setShareAmount(s); setStep(3); }} onBack={() => setStep(1)} />}
      {step === 3 && <TipSelect    onNext={t => { setTip(t); setStep(4); }} onBack={() => setStep(2)} baseAmount={shareAmount} />}
      {step === 4 && <PaymentMethod total={total} onNext={() => setStep(5)} onBack={() => setStep(3)} />}
      {step === 5 && <Confirmation  total={total} onReset={() => setStep(0)} />}
    </>
  );
}
