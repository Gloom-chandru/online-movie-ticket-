import { SupportedLocale } from '@/types';

export interface TranslationDictionary {
  nav: {
    home: string;
    movies: string;
    cinemas: string;
    bestSeats: string;
    offers: string;
    login: string;
    signUp: string;
  };
  checkout: {
    title: string;
    subtitle: string;
    customerDetails: string;
    fullName: string;
    mobileNumber: string;
    emailAddress: string;
    bookingDetails: string;
    paymentMethods: string;
    bookingSummary: string;
    promoCode: string;
    apply: string;
    subtotal: string;
    convenienceFee: string;
    taxes: string;
    discount: string;
    totalPayable: string;
    payCtaPrefix: string;
    lockCountdown: string;
    lockExpiredTitle: string;
    lockExpiredDesc: string;
    refundNoticeTitle: string;
    refundNoticeBody: string;
  };
  paymentFailure: {
    heading: string;
    txRef: string;
    bookingRef: string;
    status: string;
    retry: string;
    chooseAnother: string;
    returnToBooking: string;
  };
  ticket: {
    confirmedTitle: string;
    confirmedSubtitle: string;
    downloadPdf: string;
    emailTicket: string;
    emailSentNotice: string;
    viewMyBookings: string;
    presentAtGate: string;
  };
  legal: {
    publicOffer: string;
    refundPolicy: string;
    paymentPolicy: string;
    cancellationPolicy: string;
  };
}

export const TRANSLATIONS: Record<SupportedLocale, TranslationDictionary> = {
  en: {
    nav: {
      home: 'Home',
      movies: 'Movies',
      cinemas: 'Cinemas',
      bestSeats: 'Best Seats',
      offers: 'Offers',
      login: 'Login',
      signUp: 'Sign Up',
    },
    checkout: {
      title: 'Checkout & Reservation',
      subtitle: 'Bukhara, Uzbekistan • Timezone: Asia/Tashkent • Currency: UZS',
      customerDetails: 'Customer Information',
      fullName: 'Full Name',
      mobileNumber: 'Mobile Number (+998)',
      emailAddress: 'Email Address',
      bookingDetails: 'Booking Details',
      paymentMethods: 'Uzbekistan & International Payment Methods',
      bookingSummary: 'Payment Summary',
      promoCode: 'Promo / Privilege Code',
      apply: 'Apply',
      subtotal: 'Ticket Subtotal',
      convenienceFee: 'Convenience Fee',
      taxes: 'Applicable Taxes (Configurable)',
      discount: 'Coupon Discount',
      totalPayable: 'Total Payable',
      payCtaPrefix: 'PAY',
      lockCountdown: 'Seats temporarily reserved for',
      lockExpiredTitle: 'Seat reservation timer expired',
      lockExpiredDesc: 'Your temporary seat lock expired and seats were released. Please reselect seats.',
      refundNoticeTitle: 'Cancellation & Refund Disclosure',
      refundNoticeBody:
        'Refund eligibility and provider settlement timing depend on the selected Uzbekistan gateway agreement. Cancellations prior to cutoff may incur a configurable service charge.',
    },
    paymentFailure: {
      heading: 'Payment Could Not Be Completed',
      txRef: 'Transaction Reference',
      bookingRef: 'Booking Reference',
      status: 'Payment Status',
      retry: 'Retry Payment',
      chooseAnother: 'Choose Another Payment Method',
      returnToBooking: 'Return to Booking',
    },
    ticket: {
      confirmedTitle: 'Booking Confirmed!',
      confirmedSubtitle: 'Verified server-side reservation • Digital QR Ticket Ready',
      downloadPdf: 'Download PDF Ticket',
      emailTicket: 'Email Ticket',
      emailSentNotice: 'Confirmation ticket dispatched to your email.',
      viewMyBookings: 'View My Bookings',
      presentAtGate: 'Present pass at entry gate',
    },
    legal: {
      publicOffer: 'Public Offer',
      refundPolicy: 'Refund Policy',
      paymentPolicy: 'Payment Policy',
      cancellationPolicy: 'Ticket Cancellation Policy',
    },
  },
  uz: {
    nav: {
      home: 'Bosh sahifa',
      movies: 'Filmlar',
      cinemas: 'Kinoteatrlar',
      bestSeats: 'Eng yaxshi o‘rinlar',
      offers: 'Takliflar',
      login: 'Kirish',
      signUp: 'Ro‘yxatdan o‘tish',
    },
    checkout: {
      title: 'To‘lov va Band qilish',
      subtitle: 'Buxoro, O‘zbekiston • Vaqt mintaqasi: Asia/Tashkent • Valyuta: UZS',
      customerDetails: 'Mijoz ma’lumotlari',
      fullName: 'To‘liq ism',
      mobileNumber: 'Telefon raqami (+998)',
      emailAddress: 'Elektron pochta',
      bookingDetails: 'Chipta tafsilotlari',
      paymentMethods: 'Mahalliy va Xalqaro to‘lov tizimlari',
      bookingSummary: 'To‘lov hisoboti',
      promoCode: 'Promo kod',
      apply: 'Qo‘llash',
      subtotal: 'Chiptalar narxi',
      convenienceFee: 'Xizmat haqi',
      taxes: 'Soliqlar (sozlanadigan)',
      discount: 'Chegirma',
      totalPayable: 'Jami to‘lov',
      payCtaPrefix: 'TO‘LASH',
      lockCountdown: 'O‘rinlar vaqtincha band qilindi:',
      lockExpiredTitle: 'Band qilish vaqti tugadi',
      lockExpiredDesc: 'Vaqtinchalik band muddati tugadi va o‘rinlar bo‘shatildi. Iltimos, qayta tanlang.',
      refundNoticeTitle: 'Bekor qilish va Qaytarish shartlari',
      refundNoticeBody:
        'Pulni qaytarish shartlari tanlangan to‘lov provayderi kelishuviga bog‘liq. Seansdan oldin bekor qilishda xizmat haqi ushlab qolinishi mumkin.',
    },
    paymentFailure: {
      heading: 'To‘lovni amalga oshirib bo‘lmadi',
      txRef: 'Tranzaksiya raqami',
      bookingRef: 'Buyurtma raqami',
      status: 'To‘lov holati',
      retry: 'Qayta urinish',
      chooseAnother: 'Boshqa usulni tanlash',
      returnToBooking: 'Buyurtmaga qaytish',
    },
    ticket: {
      confirmedTitle: 'Buyurtma tasdiqlandi!',
      confirmedSubtitle: 'Server orqali tasdiqlangan • Raqamli QR chipta tayyor',
      downloadPdf: 'PDF chiptani yuklash',
      emailTicket: 'Emailga yuborish',
      emailSentNotice: 'Tasdiqlangan chipta elektron pochtangizga yuborildi.',
      viewMyBookings: 'Chiptalarimni ko‘rish',
      presentAtGate: 'Kirish eshigida QR kodni ko‘rsating',
    },
    legal: {
      publicOffer: 'Ommaviy oferta',
      refundPolicy: 'Pulni qaytarish siyosati',
      paymentPolicy: 'To‘lov siyosati',
      cancellationPolicy: 'Chiptani bekor qilish siyosati',
    },
  },
  ru: {
    nav: {
      home: 'Главная',
      movies: 'Фильмы',
      cinemas: 'Кинотеатры',
      bestSeats: 'Лучшие места',
      offers: 'Акции',
      login: 'Войти',
      signUp: 'Регистрация',
    },
    checkout: {
      title: 'Оформление и Оплата',
      subtitle: 'Бухара, Узбекистан • Часовой пояс: Asia/Tashkent • Валюта: UZS',
      customerDetails: 'Данные покупателя',
      fullName: 'ФИО',
      mobileNumber: 'Мобильный телефон (+998)',
      emailAddress: 'Электронная почта',
      bookingDetails: 'Детали бронирования',
      paymentMethods: 'Платежные системы Узбекистана и мира',
      bookingSummary: 'Итог оплаты',
      promoCode: 'Промокод',
      apply: 'Применить',
      subtotal: 'Стоимость билетов',
      convenienceFee: 'Сервисный сбор',
      taxes: 'Налоги (настраиваемые)',
      discount: 'Скидка',
      totalPayable: 'Итого к оплате',
      payCtaPrefix: 'ОПЛАТИТЬ',
      lockCountdown: 'Места временно удержаны на',
      lockExpiredTitle: 'Время бронирования истекло',
      lockExpiredDesc: 'Срок временной блокировки мест истёк. Пожалуйста, выберите места заново.',
      refundNoticeTitle: 'Условия отмены и возврата',
      refundNoticeBody:
        'Возможность возврата и сроки зачисления зависят от регламента выбранного платежного провайдера. При отмене может удерживаться сервисный сбор.',
    },
    paymentFailure: {
      heading: 'Платеж не был завершен',
      txRef: 'Номер транзакции',
      bookingRef: 'Номер брони',
      status: 'Статус платежа',
      retry: 'Повторить оплату',
      chooseAnother: 'Выбрать другой способ',
      returnToBooking: 'Вернуться к брони',
    },
    ticket: {
      confirmedTitle: 'Бронирование подтверждено!',
      confirmedSubtitle: 'Проверено на сервере • Цифровой QR-билет готов',
      downloadPdf: 'Скачать PDF билет',
      emailTicket: 'Отправить на Email',
      emailSentNotice: 'Билет отправлен на вашу электронную почту.',
      viewMyBookings: 'Мои билеты',
      presentAtGate: 'Предъявите QR-код при входе',
    },
    legal: {
      publicOffer: 'Публичная оферта',
      refundPolicy: 'Политика возврата',
      paymentPolicy: 'Политика оплаты',
      cancellationPolicy: 'Правила отмены билетов',
    },
  },
};

