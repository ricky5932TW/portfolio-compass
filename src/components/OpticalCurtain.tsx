export interface OpticalCurtainProps {
  active: boolean;
}

export default function OpticalCurtain({ active }: OpticalCurtainProps) {
  return (
    <div
      id="optical-curtain"
      className={`optical-curtain${active ? ' active' : ''}`}
      aria-hidden="true"
    />
  );
}
