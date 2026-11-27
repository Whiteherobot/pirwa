import { PhantomProvider, AddressType } from "@phantom/react-sdk";
import PruebaBilletera from "./PruebaBilletera";

const appId = import.meta.env.VITE_PHANTOM_APP_ID as string | undefined;

export default function App() {
  return (
    <PhantomProvider
      config={{
        // Google solo se habilita cuando hay appId de phantom.com/portal.
        providers: appId ? ["google", "injected"] : ["injected"],
        appId,
        addressTypes: [AddressType.solana],
        authOptions: { redirectUrl: window.location.origin },
      }}
      appName="remesa"
    >
      <PruebaBilletera />
    </PhantomProvider>
  );
}
