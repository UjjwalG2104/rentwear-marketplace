import React from 'react';

const Terms = () => {
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-xl shadow-sm p-8 sm:p-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Terms of Service</h1>
          <p className="text-sm text-gray-500 mb-8">Last updated: November 2026</p>

          <div className="space-y-6 text-gray-600 leading-relaxed text-sm sm:text-base">
            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">1. Agreement to Terms</h2>
              <p>
                By accessing or using RentWear, you agree to be bound by these Terms of Service
                and all applicable laws and regulations. If you do not agree with any of these terms,
                you are prohibited from using this platform.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">2. Marketplace Service & Rental Rules</h2>
              <p>
                RentWear provides an online peer-to-peer clothing rental platform connecting renters
                with item owners. Renters agree to return garments in the agreed-upon timeframe
                and condition. Owners warrant that listed items are authentic, accurately described,
                and properly cleaned before handover.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">3. Deposits and Damages</h2>
              <p>
                Renters are responsible for maintaining the condition of rented items during the rental period.
                Security deposits may be applied toward garment cleaning, repair, or replacement costs in the event
                of loss or damage beyond normal wear and tear.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">4. User Conduct and Account Termination</h2>
              <p>
                Users must provide accurate registration details and maintain account security.
                RentWear reserves the right to suspend or terminate accounts that violate platform policies,
                engage in fraudulent transactions, or abuse rental agreements.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">5. Limitation of Liability</h2>
              <p>
                RentWear is not liable for indirect, incidental, or consequential damages resulting from
                transactions between renters and item owners, to the fullest extent permitted by applicable law.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">6. Contact Information</h2>
              <p>
                If you have questions regarding these Terms, please contact us at terms@rentwear.com.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Terms;

