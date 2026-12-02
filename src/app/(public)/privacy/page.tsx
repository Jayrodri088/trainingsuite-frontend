"use client";

import { siteFonts } from "@/lib/fonts";
import { T } from "@/components/t";

export default function PrivacyPage() {
  return (
    <div className={`${siteFonts} dash min-h-screen bg-white`}>
      <section className="bg-[#00329C] text-white">
        <div className="site-wrap py-12 lg:py-20">
          <h1 className="display text-[clamp(44px,6vw,88px)] !leading-none text-white"><T>Privacy Policy</T></h1>
        </div>
      </section>
      <article className="site-wrap py-12 lg:py-20">
        <div className="legal">
          <p className="text-[15px] text-[#3D4A68]"><T>Last updated: January 2026</T></p>

          <h2><T>1. Information We Collect</T></h2>
          <p>
            <T>We collect information you provide directly to us, such as when you create an account, enroll in courses, or contact us for support.</T>
          </p>

          <h2><T>2. How We Use Your Information</T></h2>
          <p>
            <T>We use the information we collect to provide, maintain, and improve our services, to process transactions, and to communicate with you.</T>
          </p>

          <h2><T>3. Information Sharing</T></h2>
          <p>
            <T>We do not share your personal information with third parties except as described in this privacy policy or with your consent.</T>
          </p>

          <h2><T>4. Data Security</T></h2>
          <p>
            <T>We take reasonable measures to help protect your personal information from loss, theft, misuse, unauthorized access, disclosure, alteration, and destruction.</T>
          </p>

          <h2><T>5. Cookies</T></h2>
          <p>
            <T>We use cookies and similar technologies to collect information about your browsing activities and to personalize your experience on our platform.</T>
          </p>

          <h2><T>6. Your Rights</T></h2>
          <p>
            <T>You have the right to access, update, or delete your personal information at any time through your account settings.</T>
          </p>

          <h2><T>7. Changes to This Policy</T></h2>
          <p>
            <T>We may update this privacy policy from time to time. We will notify you of any changes by posting the new privacy policy on this page.</T>
          </p>

          <h2><T>8. Contact Us</T></h2>
          <p>
            <T>If you have any questions about this Privacy Policy, please contact us.</T>
          </p>
        </div>
      </article>
    </div>
  );
}
