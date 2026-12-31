import { useLanguage } from '@/contexts/LanguageContext';

export function LegalPage({ type }: { type: 'privacy' | 'terms' }) {
  const { lang } = useLanguage();
  const isPrivacy = type === 'privacy';

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-8">
      <h1 className="font-editorial text-3xl font-semibold text-brand-brown">
        {isPrivacy
          ? lang === 'ar'
            ? 'سياسة الخصوصية'
            : 'Privacy Policy'
          : lang === 'ar'
            ? 'الشروط والأحكام'
            : 'Terms & Conditions'}
      </h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-brand-taupe">
        {isPrivacy ? (
          <>
            <p>
              {lang === 'ar'
                ? 'تُستخدم بيانات الطلب (الاسم، رقم الهاتف، العنوان، وملاحظات التوصيل) حصريًا لمعالجة طلبك والتواصل معك لتأكيده عبر WhatsApp Business وتوصيله.'
                : 'Order details (name, phone, address, and delivery notes) are used solely to process, confirm via WhatsApp Business, and deliver your order.'}
            </p>
            <p>
              {lang === 'ar'
                ? 'لا نقوم بجمع بيانات بطاقات الدفع على الموقع ولا نشارك بياناتك مع أطراف غير مصرح لها.'
                : 'We do not collect payment card information on the website and never share your private details with unauthorized parties.'}
            </p>
          </>
        ) : (
          <>
            <p>
              {lang === 'ar'
                ? 'تقديم الطلب عبر موقع MR PROTEIN يُعد طلب حجز بانتظار التأكيد النهائي من الإدارة عبر WhatsApp Business. لا يتم خصم أي مبالغ إلكترونيًا عبر الموقع.'
                : 'Submitting an order on MR PROTEIN constitutes a request awaiting confirmation by our team via WhatsApp Business. No online payment is charged on the site.'}
            </p>
            <p>
              {lang === 'ar'
                ? 'تخضع الأسعار النهائية، رسوم الشحن حسب المحافظة، والتوفر للتأكيد المباشر قبل الشحن.'
                : 'Final pricing, delivery fees by governorate, and availability are confirmed directly prior to dispatch.'}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
