import React from 'react';

const Privacy = () => {
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-xl shadow-sm p-8 sm:p-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Privacy Policy</h1>
          <p className="text-sm text-gray-500 mb-8">Last updated: November 2026</p>

          <div className="space-y-6 text-gray-600 leading-relaxed text-sm sm:text-base">
            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">1. Information We Collect</h2>
              <p>
                RentWear collects information you provide directly to us when creating an account,
                listing garments, making rental requests, and communicating with other users. This
                may include your name, email address, phone number, physical address, and transaction details.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">2. How We Use Your Information</h2>
              <p>
                We use the information collected to operate and improve our rental marketplace,
                facilitate bookings between renters and clothing owners, authenticate user identities,
                process transactions, and provide customer support.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">3. Data Sharing and Disclosure</h2>
              <p>
                We only share personal information necessary to facilitate rentals between users
                (e.g., delivery contact details between a renter and lender). We do not sell your personal data
                to third parties.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">4. Security</h2>
              <p>
                We take reasonable measures to protect your personal information from loss, theft, misuse,
                and unauthorized access using industry-standard encryption practices.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">5. Contact Us</h2>
              <p>
                If you have questions about this Privacy Policy, please reach out to our team at support@rentwear.com.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Privacy;

