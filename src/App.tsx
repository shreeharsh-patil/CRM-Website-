import { useCallback, useState } from 'react';
import { CustomerLogo } from './data/haldenData';
import { FeaturesSection } from './components/FeaturesSection';
import {
  ContactSalesModal,
  CustomerStoryModal,
  FooterSheetModal,
  NavigationDrawer,
  SalesInquiryRecord,
  SignInModal,
} from './components/HaldenModals';
import { HeroSection } from './components/HeroSection';
import { IntroAndLogos } from './components/IntroAndLogos';
import { FooterSheetType, NightBandAndFooter } from './components/NightBandAndFooter';

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerLogo | null>(null);
  const [footerSheet, setFooterSheet] = useState<FooterSheetType | null>(null);
  const [externalTabIndex, setExternalTabIndex] = useState<number | null>(null);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [inquiries, setInquiries] = useState<SalesInquiryRecord[]>([]);

  const handleExternalTabHandled = useCallback(() => {
    setExternalTabIndex(null);
  }, []);

  return (
    <div className="halden-page-backdrop">
      <div className="halden-sheet" data-signed-in={signedInEmail ? 'true' : 'false'}>
        <HeroSection
          menuOpen={menuOpen}
          onToggleMenu={() => setMenuOpen((prev) => !prev)}
          onOpenSignIn={() => setSignInOpen(true)}
          onOpenContactSales={() => setContactOpen(true)}
          signedInEmail={signedInEmail}
          onSignOut={() => setSignedInEmail(null)}
        />

        <main>
          <IntroAndLogos onSelectCustomer={(c) => setSelectedCustomer(c)} />

          <FeaturesSection
            externalTabIndex={externalTabIndex}
            onExternalTabHandled={handleExternalTabHandled}
          />

          <NightBandAndFooter
            onOpenContactSales={() => setContactOpen(true)}
            onOpenFooterSheet={(sheet) => setFooterSheet(sheet)}
          />
        </main>

        <NavigationDrawer
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          onJumpToFeatureTab={(idx) => setExternalTabIndex(idx)}
          onOpenSignIn={() => setSignInOpen(true)}
          onOpenContactSales={() => setContactOpen(true)}
          signedInEmail={signedInEmail}
          onSignOut={() => setSignedInEmail(null)}
          inquiryCount={inquiries.length}
        />

        <ContactSalesModal
          open={contactOpen}
          onClose={() => setContactOpen(false)}
          onSubmitInquiry={(rec) => setInquiries((prev) => [rec, ...prev])}
          recentInquiries={inquiries}
        />

        <SignInModal
          open={signInOpen}
          onClose={() => setSignInOpen(false)}
          onSignedIn={(email) => setSignedInEmail(email)}
        />

        <CustomerStoryModal
          customer={selectedCustomer}
          onClose={() => setSelectedCustomer(null)}
          onContactSales={() => setContactOpen(true)}
        />

        <FooterSheetModal
          sheet={footerSheet}
          onClose={() => setFooterSheet(null)}
        />
      </div>
    </div>
  );
}
