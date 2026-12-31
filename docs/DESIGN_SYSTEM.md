# MR PROTEIN — نظام التصميم (Design System)

> **حالة الوثيقة:** مسودة المرحلة الأولى (Phase 1) — مرجع التطوير والواجهات الموحّد (RTL-First & Bilingual).  
> **الهدف:** توفير لغة تصميم قابلة لإعادة الاستخدام (Reusable Design System) تضمن الاتساق، الوصولية (WCAG 2.1 AA)، والأداء العالي عبر الموقع ولوحة الإدارة.

---

## 1. معمارية الرموز التصميمية (Design Tokens Architecture)

تُبنى الواجهة باستخدام **CSS Custom Properties** مقسمة إلى طبقتين: رموز أساسية (Primitives) ورموز دلالية (Semantic Tokens) لتسهيل الصيانة وتبديل السمات مستقبلاً.

```css
:root {
  /* === Color Primitives & Semantic Surfaces === */
  --color-bg-canvas: #FAF8F5;        /* Off White - الخلفية الرئيسية */
  --color-bg-surface: #F5EFE6;       /* Warm Cream - خلفية الأقسام والبطاقات */
  --color-bg-blush: #EAD9D2;         /* Soft Blush - خلفية لمسات جمالية */
  --color-bg-dark: #2A1E17;          /* Deep Brown - الخلفيات الداكنة والهيرو */

  /* === Text & Foreground === */
  --color-text-primary: #2A1E17;     /* Deep Brown */
  --color-text-secondary: #6B5B51;   /* Muted Taupe */
  --color-text-on-dark: #FAF8F5;     /* Off White */
  --color-text-gold: #8F7139;        /* Accessible Gold (على الخلفيات الفاتحة) */

  /* === Brand Accents & Borders === */
  --color-accent-gold: #C8A96A;      /* Champagne Gold (زخرفي / على الداكن) */
  --color-border-subtle: #E4DDD4;    /* Warm Hairline */
  --color-border-strong: #C8A96A;

  /* === Semantic Status === */
  --color-status-success: #3F6A4E;
  --color-status-warning: #9E6A26;
  --color-status-error: #A6443D;
  --color-whatsapp-surface: #2A1E17; /* زر واتساب متناغم مع الهوية */
  --color-whatsapp-accent: #25D366;  /* يُستخدم فقط للأيقونة الصغيرة عند الحاجة */

  /* === Spacing Scale (8pt Grid) === */
  --space-1: 0.25rem;  /* 4px */
  --space-2: 0.5rem;   /* 8px */
  --space-3: 0.75rem;  /* 12px */
  --space-4: 1rem;     /* 16px */
  --space-6: 1.5rem;   /* 24px */
  --space-8: 2rem;     /* 32px */
  --space-12: 3rem;    /* 48px */
  --space-16: 4rem;    /* 64px */
  --space-24: 6rem;    /* 96px */

  /* === Radii & Elevation === */
  --radius-none: 0px;
  --radius-sm: 2px;
  --radius-md: 4px;
  --radius-pill: 9999px;
  --shadow-subtle: 0 8px 24px rgba(42, 30, 23, 0.06);
  --shadow-drawer: -12px 0 36px rgba(42, 30, 23, 0.12);

  /* === Motion === */
  --ease-luxury: cubic-bezier(0.22, 1, 0.36, 1);
  --duration-fast: 180ms;
  --duration-base: 320ms;
  --duration-slow: 550ms;
}
```

**المبرر (UX / Business Rationale):** اعتماد Semantic Tokens يفصل بين القيمة اللونية ودورها في الواجهة، مما يسرّع التطوير في Phase 2 ويمنع تضارب الألوان بين الصفحات.

---

## 2. مقياس الخطوط المتجاوب (Fluid Typography Scale)

يستخدم النظام دالة `clamp()` لضمان تدرج سلس بين الجوال وسطح المكتب دون قفزات حادة.

| المستوى | الدور | المقاس المتجاوب (`clamp`) | ارتفاع السطر (AR / EN) | الوزن |
| :--- | :--- | :--- | :--- | :--- |
| `Display XL` | عنوان الهيرو الرئيسي | `clamp(2.25rem, 4vw + 1rem, 4rem)` | `1.25` / `1.1` | `500–600` |
| `H1` | عنوان الصفحة الرئيسي | `clamp(1.875rem, 2.5vw + 1rem, 3rem)` | `1.3` / `1.15` | `600` |
| `H2` | عناوين الأقسام | `clamp(1.5rem, 1.8vw + 0.9rem, 2.25rem)` | `1.35` / `1.2` | `600` |
| `H3` | عناوين البطاقات والمجموعات | `clamp(1.25rem, 1vw + 0.85rem, 1.5rem)` | `1.4` / `1.3` | `500` |
| `Body LG` | نصوص تمهيدية وقصة العلامة | `1.125rem` (`18px`) | `1.75` / `1.6` | `400` |
| `Body Base` | النصوص الأساسية والوصف | `1rem` (`16px`) | `1.7` / `1.55` | `400` |
| `Body SM` | البيانات الثانوية والمكونات | `0.875rem` (`14px`) | `1.6` / `1.5` | `400–500` |
| `Caption` | الشارات، التسميات، الـ SKU | `0.75rem` (`12px`) | `1.5` / `1.4` | `500` |

---

## 3. شبكة التخطيط المتجاوبة (Responsive Grid & Breakpoints)

| نقطة التوقف (Breakpoint) | عرض الشاشة | عدد الأعمدة | الهامش الخارجي (Container Padding) | الفجوة (Gutter) |
| :--- | :--- | :--- | :--- | :--- |
| **Mobile (Default)** | `< 640px` | `4` أعمدة | `16px` (`--space-4`) | `16px` |
| **Tablet** | `640px – 1023px` | `8` أعمدة | `32px` (`--space-8`) | `24px` |
| **Desktop** | `1024px – 1439px` | `12` عمودًا | `48px` (`--space-12`) | `24px` |
| **Wide Desktop** | `≥ 1440px` | `12` عمودًا (Max-width: `1360px`) | متمركز أفقيًا | `32px` |

**المبرر (UX / Business Rationale):** التصميم يبدأ من الجوال (Mobile-First) لأن النسبة الغالبة من زيارات مواقع التجميل والانتقال إلى واتساب تأتي من الهواتف الذكية.

---

## 4. الحركة والتفاعلات الدقيقة (Motion & Reduced Motion)

- **الخصائص المسموح بتحريكها (GPU-Only):** `transform` و `opacity` فقط؛ يُمنع تحريك `width` أو `height` أو `top/left` لتجنب إعادة حساب التخطيط (Layout Thrashing).
- **أسلوب الحركة:** دخول ناعم متدرج (Soft Reveal) للعناوين، وتكبير طفيف لصورة المنتج عند التمرير (`scale(1.03)` خلال `450ms` باستخدام `--ease-luxury`).
- **دعم تقليل الحركة (`prefers-reduced-motion: reduce`):**

| التفاعل | السلوك القياسي | السلوك عند تفعيل `prefers-reduced-motion` |
| :--- | :--- | :--- |
| ظهور الأقسام عند التمرير | انتقال عمودي `16px` + تلاشي `550ms` | ظهور فوري (`opacity: 1`، بدون إزاحة) |
| فتح درج الحقيبة (Bag Drawer) | انزلاق جانبي ناعم `320ms` | ظهور فوري بتلاشي بسيط أو بدون حركة |
| تمرير الفأرة على بطاقة المنتج | تكبير الصورة `1.03` وظهور الزر السريع | تغيير حدود/تظليل فقط بدون تكبير |

**المبرر (UX / Business Rationale):** احترام إعدادات النظام لتقليل الحركة ضرورة وصولية (Accessibility) ويحافظ على أداء ممتاز على الأجهزة المتوسطة.

---

## 5. مواصفات المكونات الأساسية (Core Component Specifications)

### 5.1 الأزرار (Buttons — `min-height: 44px`)
1. **Primary CTA:** خلفية `Deep Brown (#2A1E17)`، نص `Off White (#FAF8F5)`، حدود `1px solid #2A1E17`. عند التحويم: يتحول إلى `#3D2C22` مع لمسة ذهبية على الحد. يُستخدم لإجراء **"أضف للطلب"** و **"إرسال الطلب"**.
2. **Secondary / Editorial Outline:** خلفية شفافة، حد `1px solid #2A1E17`، نص `#2A1E17`. يُستخدم لتصفح المجموعات أو عرض التفاصيل.
3. **WhatsApp Concierge CTA:** خلفية `Warm Cream (#F5EFE6)` أو `Deep Brown (#2A1E17)` مع حد ذهبي رفيع وأيقونة واتساب خطية أنيقة. **لا يُستخدم اللون الأخضر الفاقع كخلفية زر كاملة** حتى لا يكسر فخامة الهوية البصرية.
4. **Disabled State:** تباين مخفض (`opacity: 0.45`) ومؤشر `not-allowed` (مثلاً عند نفاد المخزون).

### 5.2 بطاقة المنتج (Product Card)
- **التشريح من الأعلى للأسفل:**
  1. حاوية صورة بنسبة `3:4` على خلفية `#F5EFE6`، مع شارة حالة في الزاوية العلوية (مثل: "جديد" أو "نفد المخزون" — حد أقصى شارة واحدة).
  2. اسم الفئة بخط `Caption` ولون `--color-text-gold`.
  3. اسم المنتج (سطران كحد أقصى مع اقتطاع أنيق).
  4. السعر (أو نص: `[يُحدد من لوحة الإدارة]`) + الحجم (مثل `250 ml` إذا توفر).
  5. زر سريع مدمج: **"أضف للطلب"** (أو **"استفسر عبر واتساب"** إذا كان غير متوفر).

### 5.3 الهيدر المتنقل (Sticky Header & Mobile Drawer)
- **سطح المكتب:** شريط علوي شفاف فوق الهيرو (عند أعلى الصفحة) يتحول إلى `#FAF8F5` بحد سفلي `#E4DDD4` عند التمرير. يضم: الشعار في المنتصف أو اليمين (حسب RTL/LTR)، روابط المجموعات والمنتجات، مبدّل اللغة (`AR | EN`)، أيقونة البحث، أيقونة تتبع الطلب، وأيقونة حقيبة الطلب مع عداد رقمي.
- **الجوال:** قائمة جانبية (Slide-over Drawer) تفتح من جهة البداية المنطقية (`inline-start`) مع روابط كبيرة سهلة اللمس.

### 5.4 درج حقيبة الطلب (Slide-Over Shopping Bag Drawer)
- يفتح من جهة النهاية (`inline-end`: اليسار في RTL، اليمين في LTR) دون مغادرة الصفحة الحالية.
- يعرض العناصر المضافة، التحكم في الكمية (`-` / `+` / حذف)، الإجمالي التقديري، ورسالة توضيحية ثابتة: *"لا يوجد دفع إلكتروني الآن — يتم تأكيد الطلب عبر WhatsApp Business"*.

### 5.5 حقول الإدخال والنماذج (Form Inputs)
- ارتفاع لا يقل عن `48px`، تسمية واضحة أعلى الحقل (لا تعتمد على الـ Placeholder فقط)، حدود `1px solid #E4DDD4`، وحالة تركيز واضحة بحد `2px solid #8F7139`، مع رسائل خطأ نصية أسفل الحقل بلون `#A6443D` مرتبطة عبر `aria-describedby`.

---

## 6. قواعد RTL-First و LTR والوصولية (Accessibility & Logical CSS)

1. **الخصائص المنطقية (CSS Logical Properties):** يُلزم جميع المطورين باستخدام `margin-inline-start`، `padding-inline-end`، `inset-inline-start`، و`text-align: start` بدلاً من `left` و`right` لضمان انعكاس الواجهة تلقائيًا بين العربية (`dir="rtl"`) والإنجليزية (`dir="ltr"`).
2. **التباين والتركيز (Contrast & Focus):** جميع النصوص التفاعلية تحقق نسبة تباين `≥ 4.5:1`، وجميع العناصر القابلة للنقر تدعم التنقل بلوحة المفاتيح (`Tab` / `Enter` / `Esc`) مع حلقة تركيز مرئية (`:focus-visible`).
3. **أهداف اللمس (Touch Targets):** جميع الأزرار، الروابط في القوائم، وأزرار الكمية لا تقل عن `44px × 44px`.
4. **النصوص البديلة (Alt Text):** كل صورة منتج أو صورة تحريرية تلتزم بوجود `alt` وصفي بالعربية والإنجليزية عبر مكتبة الوسائط في لوحة الإدارة.

**المبرر (UX / Business Rationale):** تطبيق Logical Properties وWCAG منذ مرحلة نظام التصميم يمنع تكاليف إعادة الهيكلة عند إضافة اللغة الإنجليزية أو تدقيق الوصولية لاحقًا.
