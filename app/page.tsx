"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  Phone,
  MessageCircle,
  Instagram,
  Facebook,
  Music,
  Grid,
  Calendar,
  Gauge,
  Fuel,
  Cog,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { client } from "@/sanity/lib/client";
import imageUrlBuilder from "@sanity/image-url";
// === إضافة: مكون الستوري الغمّاز + زر تثبيت التطبيق PWA ===
import ShowroomStoryAvatar, { ShowroomStory } from "./components/ShowroomStoryAvatar";
import PwaInstallButton from "./components/PwaInstallButton";

// إعداد أداة الصور
const builder = imageUrlBuilder(client);
function urlFor(source: any) {
  return source ? builder.image(source) : null;
}

// === إضافة: جلب الستوري طازجاً دون كاش (إضافة/حذف تظهر فوراً) ===
const storiesClient = client.withConfig({ useCdn: false });
const NO_STORE: any = { cache: "no-store" };

const STORY_QUERY = `*[_type == "story" && !(_id in path("drafts.**")) && coalesce(createdAt, _createdAt) >= $since]
  | order(coalesce(createdAt, _createdAt) desc) {
  _id,
  title,
  mediaType,
  "imageUrl": image.asset->url,
  "videoUrl": video.asset->url,
  priceTag,
  "createdAt": coalesce(createdAt, _createdAt),
  "linkedProductId": linkedProduct->_id
}`;

async function fetchStories(): Promise<ShowroomStory[]> {
  // الستوري النشط لآخر 24 ساعة فقط
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const data = await storiesClient.fetch(STORY_QUERY, { since }, NO_STORE);
  return Array.isArray(data) ? data : [];
}

// قائمة 58 ولاية جزائرية
const WILAYAS = [
  "01 - أدرار", "02 - الشلف", "03 - الأغواط", "04 - أم البواقي", "05 - باتنة",
  "06 - بجاية", "07 - بسكرة", "08 - بشار", "09 - البليدة", "10 - البويرة",
  "11 - تمنراست", "12 - تبسة", "13 - تلمسان", "14 - تيارت", "15 - تيزي وزو",
  "16 - الجزائر", "17 - الجلفة", "18 - جيجل", "19 - سطيف", "20 - سعيدة",
  "21 - سكيكدة", "22 - سيدي بلعباس", "23 - عنابة", "24 - قالمة", "25 - قسنطينة",
  "26 - المدية", "27 - مستغانم", "28 - المسيلة", "29 - معسكر", "30 - ورقلة",
  "31 - وهران", "32 - البيض", "33 - إليزي", "34 - برج بوعريريج", "35 - بومرداس",
  "36 - الطارف", "37 - تندوف", "38 - تيسمسيلت", "39 - الوادي", "40 - خنشلة",
  "41 - سوق أهراس", "42 - تيبازة", "43 - ميلة", "44 - عين الدفلى", "45 - النعامة",
  "46 - عين تموشنت", "47 - غرداية", "48 - غليزان", "49 - تيميمون", "50 - برج باجي مختار",
  "51 - أولاد جلال", "52 - بني عباس", "53 - عين صالح", "54 - عين قزام", "55 - تقرت",
  "56 - جانت", "57 - المغير", "58 - المنيعة",
];

// تنسيق السعر بمسافات بين الآلاف (يدعم النصوص والأرقام والفواصل)
const formatPrice = (price: number | string) => {
  if (!price) return "0";
  const cleaned = String(price).replace(/[, \s]+/g, "");
  const num = Number(cleaned);
  return isNaN(num) ? String(price) : num.toLocaleString("fr-DZ");
};

// إضافة كلمة km تلقائياً وتنسيق العداد
const formatMileage = (mileage: string | number) => {
  if (!mileage && mileage !== 0) return "0 km";
  const str = String(mileage).trim();
  if (!str) return "0 km";
  if (str.toLowerCase().includes("km")) return str;
  const cleaned = str.replace(/[, \s]+/g, "");
  const num = Number(cleaned);
  return isNaN(num) ? `${str} km` : `${num.toLocaleString("fr-DZ")} km`;
};

export default function LuxuryCarShowroom() {
  // ================= STATES (المتغيرات) =================
  const productsSectionRef = useRef<HTMLDivElement>(null);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [viewProduct, setViewProduct] = useState<any>(null);
  const [showInfoBar, setShowInfoBar] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  // === إضافة حالة الستوري ===
  const [stories, setStories] = useState<ShowroomStory[]>([]);
  const [loading, setLoading] = useState(true);

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    address: "",
    wilaya: "",
  });

  // ================= جلب البيانات من Sanity =================
  useEffect(() => {
    const fetchData = async () => {
      try {
        const productQuery = `*[_type == "product"]{
          _id,
          name,
          price,
          oldPrice,
          "category": category->categoryId, 
          image,
          images,
          year,
          mileage,
          "fuel": fuelType,
          transmission
        }`;

        const categoryQuery = `*[_type == "category"] | order(_createdAt asc) {
          _id,
          name,
          categoryId,
          image
        }`;

        const [pData, cData, sData] = await Promise.all([
          client.fetch(productQuery),
          client.fetch(categoryQuery),
          fetchStories().catch(() => [] as ShowroomStory[]),
        ]);

        setAllProducts(pData);
        setCategories(cData);
        setStories(sData || []);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching data:", error);
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // === إضافة: تحديث الستوري تلقائياً (إضافة/حذف) دون إعادة تحميل ===
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const data = await fetchStories();
        if (!active) return;
        setStories((prev) =>
          JSON.stringify(prev) === JSON.stringify(data) ? prev : data
        );
      } catch (error) {
        console.error("Error refreshing stories:", error);
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const intervalId = setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      clearInterval(intervalId);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // ================= الدوال المساعدة =================
  const handleInputChange = (e: any) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const sendOrderToWhatsApp = () => {
    if (!formData.name || !formData.phone || !formData.wilaya) {
      alert("يرجى إدخال الاسم، رقم الهاتف، والولاية لتأكيد الحجز");
      return;
    }
    const myPhoneNumber = "213773656968"; // غيّر الرقم لرقم المعرض
    const message = `
👋 طلب حجز / استفسار جديد من معرض DAAS CARS:
🚗 السيارة: ${viewProduct.name}
💰 السعر: ${formatPrice(viewProduct.price)} دج
📅 السنة: ${viewProduct.year || "غير محدد"}
🛣️ العداد: ${formatMileage(viewProduct.mileage)}
⛽ الوقود: ${viewProduct.fuel || "بنزين"}
⚙️ علبة السرعة: ${viewProduct.transmission || "أوتوماتيك"}

👤 الزبون: ${formData.name}
📱 الهاتف: ${formData.phone}
📍 الولاية: ${formData.wilaya}
🏠 العنوان: ${formData.address || "غير محدد"}
    `;
    window.open(
      `https://wa.me/${myPhoneNumber}?text=${encodeURIComponent(message)}`,
      "_blank"
    );
  };

  const handleCategoryClick = (id: string) => {
    setViewProduct(null);
    setSelectedCategory(id);
    setTimeout(() => {
      if (productsSectionRef.current)
        productsSectionRef.current.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }, 100);
  };

  const handleProductClick = (product: any) => {
    setViewProduct(product);
    setActiveImageIndex(0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goHome = () => {
    setViewProduct(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    const handleScroll = () => {
      setShowInfoBar(true);
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        setShowInfoBar(false);
      }, 3000);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const displayedProducts =
    selectedCategory === "all"
      ? allProducts
      : allProducts.filter((p) => p.category === selectedCategory);

  const getProductImages = (product: any) =>
    product.images?.length
      ? product.images
      : product.image
      ? [product.image]
      : [];

  const nextImage = () => {
    if (viewProduct) {
      const images = getProductImages(viewProduct);
      setActiveImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
    }
  };

  const prevImage = () => {
    if (viewProduct) {
      const images = getProductImages(viewProduct);
      setActiveImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
    }
  };

  if (loading) {
    return (
      <div
        style={{
          height: "100vh",
          backgroundColor: "#111",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: "20px",
        }}
      >
        <div
          style={{
            width: "50px",
            height: "50px",
            border: "5px solid #333",
            borderTop: "5px solid #FFD700",
            borderRadius: "50%",
            animation: "spin 1s linear infinite",
          }}
        ></div>
        <p style={{ fontWeight: "bold", fontSize: "18px", color: "#fff" }}>
          جاري تجهيز معرض السيارات الفاخرة...
        </p>
        <style jsx>{`
          @keyframes spin {
            0% {
              transform: rotate(0deg);
            }
            100% {
              transform: rotate(360deg);
            }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div
      style={{
        fontFamily: "sans-serif",
        backgroundColor: "#f0f0f0",
        backgroundImage: 'url("/LOGO2.PNG")',
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
        minHeight: "100vh",
        direction: "rtl",
        paddingBottom: "160px",
        color: "#333",
        position: "relative",
        overflowX: "hidden",
      }}
    >
      <style jsx global>{`
        @keyframes smoothFade {
          0% {
            opacity: 0.4;
            transform: scale(0.98);
          }
          100% {
            opacity: 1;
            transform: scale(1);
          }
        }
        .animate-image {
          animation: smoothFade 0.4s ease-out forwards;
        }
      `}</style>

      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          backgroundColor: "rgba(255,255,255,0.4)",
          backdropFilter: "blur(4px)",
          zIndex: 0,
        }}
      ></div>

      <div style={{ position: "relative", zIndex: 1 }}>
        {/* HEADER */}
        <header
          style={{
            backgroundColor: "rgba(0, 0, 0, 0.95)",
            backdropFilter: "blur(15px)",
            borderBottom: "1px solid rgba(255, 215, 0, 0.3)",
            boxShadow: "0 5px 20px rgba(0,0,0,0.5)",
            height: "100px",
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            position: "fixed",
            top: "0",
            left: "0",
            zIndex: 9999,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "1400px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0 20px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
              <div
                onClick={() => handleCategoryClick("all")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  backgroundColor:
                    selectedCategory === "all"
                      ? "#FFD700"
                      : "rgba(255,255,255,0.1)",
                  color: selectedCategory === "all" ? "#000" : "#fff",
                  padding: "8px 15px",
                  borderRadius: "20px",
                  cursor: "pointer",
                  fontWeight: "bold",
                  fontSize: "13px",
                  transition: "0.3s",
                }}
              >
                <Grid size={16} />
                <span>عرض الكل</span>
              </div>

              <div className="hidden md:flex gap-4 items-center">
                {categories.slice(0, 3).map((c) => (
                  <span
                    key={c._id}
                    onClick={() => handleCategoryClick(c.categoryId)}
                    style={{
                      color: "#aaa",
                      cursor: "pointer",
                      fontSize: "13px",
                      transition: "0.3s",
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.color = "#fff")}
                    onMouseOut={(e) => (e.currentTarget.style.color = "#aaa")}
                  >
                    {c.name}
                  </span>
                ))}
              </div>
            </div>

            {/* المنتصف: شعار المعرض الغمّاز بالستوري */}
            <div
              style={{
                textAlign: "center",
                cursor: "pointer",
                position: "absolute",
                left: "50%",
                transform: "translateX(-50%)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ShowroomStoryAvatar
                logoUrl="/LOGO1.jpg"
                showroomName="DAAS CARS"
                whatsappNumber="213773656968"
                stories={stories}
                onLogoClick={goHome}
                onSelectProduct={(productId: string) => {
                  const found = allProducts.find((p) => p._id === productId);
                  if (found) handleProductClick(found);
                }}
              />
              <h1
                onClick={goHome}
                style={{
                  color: "#fff",
                  fontSize: "16px",
                  margin: 0,
                  fontFamily: "serif",
                  fontWeight: "900",
                  letterSpacing: "1px",
                }}
              >
                DAAS CARS
              </h1>
            </div>

            {/* اليسار: زر تثبيت التطبيق PWA */}
            <div style={{ display: "flex", alignItems: "center" }}>
              <PwaInstallButton />
            </div>
          </div>
        </header>

        <div style={{ height: "100px", width: "100%" }}></div>

        {/* BODY */}
        {viewProduct ? (
          <div
            style={{
              maxWidth: "1200px",
              margin: "40px auto",
              padding: "0 20px",
              display: "flex",
              flexWrap: "wrap",
              gap: "40px",
            }}
          >
            <div style={{ width: "100%", marginBottom: "10px" }}>
              <button
                onClick={goHome}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  fontSize: "16px",
                  fontWeight: "bold",
                  color: "#333",
                }}
              >
                <ArrowRight size={20} color="#FFD700" /> العودة للمعرض
              </button>
            </div>

            {/* معرض صور السيارة */}
            <div
              style={{
                flex: "1 1 500px",
                display: "flex",
                flexDirection: "column",
                gap: "20px",
              }}
            >
              <div
                style={{
                  backgroundColor: "rgba(255, 255, 255, 0.85)",
                  backdropFilter: "blur(15px)",
                  border: "1px solid rgba(255, 255, 255, 0.9)",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.1)",
                  borderRadius: "20px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "20px",
                  height: "480px",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                {getProductImages(viewProduct).length > 1 && (
                  <>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        prevImage();
                      }}
                      style={{
                        position: "absolute",
                        right: "15px",
                        top: "50%",
                        transform: "translateY(-50%)",
                        backgroundColor: "rgba(0,0,0,0.6)",
                        color: "#FFD700",
                        border: "none",
                        borderRadius: "50%",
                        width: "40px",
                        height: "40px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        zIndex: 10,
                        transition: "0.3s",
                      }}
                    >
                      <ChevronRight size={24} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        nextImage();
                      }}
                      style={{
                        position: "absolute",
                        left: "15px",
                        top: "50%",
                        transform: "translateY(-50%)",
                        backgroundColor: "rgba(0,0,0,0.6)",
                        color: "#FFD700",
                        border: "none",
                        borderRadius: "50%",
                        width: "40px",
                        height: "40px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        zIndex: 10,
                        transition: "0.3s",
                      }}
                    >
                      <ChevronLeft size={24} />
                    </button>
                  </>
                )}

                {getProductImages(viewProduct)[activeImageIndex] && (
                  <img
                    key={activeImageIndex}
                    className="animate-image"
                    src={urlFor(
                      getProductImages(viewProduct)[activeImageIndex]
                    )?.url()}
                    alt={viewProduct.name}
                    style={{
                      maxWidth: "100%",
                      maxHeight: "100%",
                      objectFit: "contain",
                      borderRadius: "12px",
                    }}
                  />
                )}
              </div>

              <div
                style={{
                  display: "flex",
                  gap: "10px",
                  overflowX: "auto",
                  paddingBottom: "10px",
                }}
              >
                {getProductImages(viewProduct).map((img: any, index: number) => (
                  <div
                    key={index}
                    onClick={() => setActiveImageIndex(index)}
                    style={{
                      width: "80px",
                      height: "80px",
                      flexShrink: 0,
                      border:
                        activeImageIndex === index
                          ? "2px solid #FFD700"
                          : "1px solid rgba(255,255,255,0.5)",
                      backgroundColor: "rgba(255,255,255,0.5)",
                      borderRadius: "10px",
                      cursor: "pointer",
                      overflow: "hidden",
                      opacity: activeImageIndex === index ? 1 : 0.7,
                      transition: "0.3s",
                    }}
                  >
                    <img
                      src={urlFor(img)?.width(150).url()}
                      alt=""
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* تفاصيل السيارة ونموذج الحجز */}
            <div style={{ flex: "1 1 400px" }}>
              <h1
                style={{
                  fontSize: "40px",
                  fontWeight: "900",
                  margin: "0 0 10px 0",
                  color: "#333",
                }}
              >
                {viewProduct.name}
              </h1>
              <div
                style={{
                  display: "flex",
                  gap: "15px",
                  alignItems: "center",
                  marginBottom: "30px",
                }}
              >
                <span
                  style={{
                    fontSize: "30px",
                    fontWeight: "bold",
                    color: "#FFD700",
                    textShadow: "0 2px 4px rgba(0,0,0,0.2)",
                  }}
                >
                  {formatPrice(viewProduct.price)} دج
                </span>
                {viewProduct.oldPrice && (
                  <span
                    style={{
                      fontSize: "20px",
                      textDecoration: "line-through",
                      color: "#999",
                    }}
                  >
                    {formatPrice(viewProduct.oldPrice)} دج
                  </span>
                )}
              </div>

              {/* المربعات الأربعة لمواصفات السيارة */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4, 1fr)",
                  gap: "12px",
                  marginBottom: "35px",
                }}
              >
                <div
                  style={{
                    backgroundColor: "rgba(255,255,255,0.85)",
                    backdropFilter: "blur(10px)",
                    border: "1px solid rgba(255,255,255,0.9)",
                    borderRadius: "16px",
                    padding: "15px 5px",
                    textAlign: "center",
                    boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
                  }}
                >
                  <Calendar
                    size={22}
                    color="#555"
                    style={{ margin: "0 auto 8px auto" }}
                  />
                  <div
                    style={{
                      fontSize: "11px",
                      color: "#777",
                      marginBottom: "3px",
                      fontWeight: "bold",
                    }}
                  >
                    السنة
                  </div>
                  <div
                    style={{
                      fontSize: "14px",
                      fontWeight: "900",
                      color: "#111",
                    }}
                  >
                    {viewProduct.year || "2024"}
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: "rgba(255,255,255,0.85)",
                    backdropFilter: "blur(10px)",
                    border: "1px solid rgba(255,255,255,0.9)",
                    borderRadius: "16px",
                    padding: "15px 5px",
                    textAlign: "center",
                    boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
                  }}
                >
                  <Gauge
                    size={22}
                    color="#555"
                    style={{ margin: "0 auto 8px auto" }}
                  />
                  <div
                    style={{
                      fontSize: "11px",
                      color: "#777",
                      marginBottom: "3px",
                      fontWeight: "bold",
                    }}
                  >
                    العداد
                  </div>
                  <div
                    style={{
                      fontSize: "13px",
                      fontWeight: "900",
                      color: "#111",
                      direction: "ltr",
                    }}
                  >
                    {formatMileage(viewProduct.mileage)}
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: "rgba(255,255,255,0.85)",
                    backdropFilter: "blur(10px)",
                    border: "1px solid rgba(255,255,255,0.9)",
                    borderRadius: "16px",
                    padding: "15px 5px",
                    textAlign: "center",
                    boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
                  }}
                >
                  <Fuel
                    size={22}
                    color="#555"
                    style={{ margin: "0 auto 8px auto" }}
                  />
                  <div
                    style={{
                      fontSize: "11px",
                      color: "#777",
                      marginBottom: "3px",
                      fontWeight: "bold",
                    }}
                  >
                    الوقود
                  </div>
                  <div
                    style={{
                      fontSize: "14px",
                      fontWeight: "900",
                      color: "#111",
                    }}
                  >
                    {viewProduct.fuel || "بنزين"}
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: "rgba(255,255,255,0.85)",
                    backdropFilter: "blur(10px)",
                    border: "1px solid rgba(255,255,255,0.9)",
                    borderRadius: "16px",
                    padding: "15px 5px",
                    textAlign: "center",
                    boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
                  }}
                >
                  <Cog
                    size={22}
                    color="#555"
                    style={{ margin: "0 auto 8px auto" }}
                  />
                  <div
                    style={{
                      fontSize: "11px",
                      color: "#777",
                      marginBottom: "3px",
                      fontWeight: "bold",
                    }}
                  >
                    علبة السرعة
                  </div>
                  <div
                    style={{
                      fontSize: "14px",
                      fontWeight: "900",
                      color: "#111",
                    }}
                  >
                    {viewProduct.transmission || "أوتوماتيك"}
                  </div>
                </div>
              </div>

              {/* نموذج الحجز والتواصل */}
              <div
                style={{
                  backgroundColor: "rgba(255, 255, 255, 0.9)",
                  backdropFilter: "blur(15px)",
                  border: "1px solid rgba(255, 255, 255, 0.9)",
                  boxShadow: "0 5px 20px rgba(0,0,0,0.08)",
                  borderRadius: "15px",
                  padding: "30px",
                }}
              >
                <h3 style={{ marginTop: 0, marginBottom: "20px", color: "#333" }}>
                  معلومات الحجز والتواصل
                </h3>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "15px",
                  }}
                >
                  <input
                    type="text"
                    name="name"
                    placeholder="الاسم الكامل"
                    value={formData.name}
                    onChange={handleInputChange}
                    style={{
                      width: "100%",
                      padding: "15px",
                      borderRadius: "8px",
                      border: "1px solid #ddd",
                      backgroundColor: "#fff",
                      color: "#333",
                    }}
                  />
                  <input
                    type="tel"
                    name="phone"
                    placeholder="رقم الهاتف"
                    value={formData.phone}
                    onChange={handleInputChange}
                    style={{
                      width: "100%",
                      padding: "15px",
                      borderRadius: "8px",
                      border: "1px solid #ddd",
                      backgroundColor: "#fff",
                      color: "#333",
                    }}
                  />
                  <select
                    name="wilaya"
                    value={formData.wilaya}
                    onChange={handleInputChange}
                    style={{
                      width: "100%",
                      padding: "15px",
                      borderRadius: "8px",
                      border: "1px solid #ddd",
                      backgroundColor: "#fff",
                      color: "#333",
                    }}
                  >
                    <option value="">اختر الولاية...</option>
                    {WILAYAS.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    name="address"
                    placeholder="البلدية / العنوان (اختياري)"
                    value={formData.address}
                    onChange={handleInputChange}
                    style={{
                      width: "100%",
                      padding: "15px",
                      borderRadius: "8px",
                      border: "1px solid #ddd",
                      backgroundColor: "#fff",
                      color: "#333",
                    }}
                  />
                  <button
                    onClick={sendOrderToWhatsApp}
                    style={{
                      backgroundColor: "#111",
                      color: "#FFD700",
                      width: "100%",
                      padding: "16px",
                      border: "none",
                      borderRadius: "8px",
                      fontSize: "18px",
                      fontWeight: "bold",
                      cursor: "pointer",
                      marginTop: "10px",
                      boxShadow: "0 5px 15px rgba(0,0,0,0.2)",
                    }}
                  >
                    اطلب الآن (WhatsApp)
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* SECTION: CATEGORIES (دوائر الماركات) */}
            <section style={{ padding: "60px 20px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  gap: "40px",
                  flexWrap: "wrap",
                }}
              >
                {categories.map((item) => (
                  <div
                    key={item._id}
                    onClick={() => handleCategoryClick(item.categoryId)}
                    style={{
                      textAlign: "center",
                      cursor: "pointer",
                      transition: "0.3s",
                    }}
                    onMouseOver={(e) =>
                      (e.currentTarget.style.transform = "translateY(-8px)")
                    }
                    onMouseOut={(e) =>
                      (e.currentTarget.style.transform = "translateY(0)")
                    }
                  >
                    <div
                      style={{
                        width: "130px",
                        height: "130px",
                        borderRadius: "50%",
                        border: "2px solid #FFD700",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        marginBottom: "15px",
                        backgroundColor: "rgba(255,255,255,0.95)",
                        boxShadow: "0 10px 20px rgba(0,0,0,0.1)",
                        transition: "0.3s",
                        overflow: "hidden",
                      }}
                    >
                      {item.image && (
                        <img
                          src={urlFor(item.image)?.url()}
                          alt={item.name}
                          style={{
                            width: "85%",
                            height: "85%",
                            objectFit: "contain",
                          }}
                        />
                      )}
                    </div>
                    <h2
                      style={{
                        fontSize: "19px",
                        fontWeight: "900",
                        color: "#000",
                        marginTop: "10px",
                      }}
                    >
                      {item.name}
                    </h2>
                  </div>
                ))}
              </div>
            </section>

            {/* SECTION: CARS GRID */}
            <section
              ref={productsSectionRef}
              style={{
                padding: "40px 20px",
                maxWidth: "1200px",
                margin: "0 auto",
              }}
            >
              <h3
                style={{
                  textAlign: "center",
                  fontSize: "30px",
                  color: "#333",
                  marginBottom: "40px",
                  fontWeight: "900",
                }}
              >
                {selectedCategory === "all"
                  ? "أحدث السيارات المتوفرة"
                  : "السيارات"}
              </h3>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                  gap: "30px",
                }}
              >
                {displayedProducts.map((product: any) => (
                  <div
                    key={product._id}
                    onClick={() => handleProductClick(product)}
                    style={{
                      backgroundColor: "rgba(255,255,255,0.85)",
                      backdropFilter: "blur(10px)",
                      border: "1px solid rgba(255,255,255,0.9)",
                      boxShadow: "0 8px 25px rgba(0,0,0,0.06)",
                      borderRadius: "15px",
                      padding: "20px",
                      textAlign: "center",
                      cursor: "pointer",
                      transition: "0.3s",
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.transform = "translateY(-10px)";
                      e.currentTarget.style.borderColor = "#FFD700";
                      e.currentTarget.style.backgroundColor = "#fff";
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.transform = "translateY(0)";
                      e.currentTarget.style.borderColor =
                        "rgba(255,255,255,0.9)";
                      e.currentTarget.style.backgroundColor =
                        "rgba(255,255,255,0.85)";
                    }}
                  >
                    <div
                      style={{
                        height: "220px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        marginBottom: "15px",
                        backgroundColor: "transparent",
                      }}
                    >
                      {getProductImages(product)[0] && (
                        <img
                          src={urlFor(getProductImages(product)[0])?.url()}
                          alt={product.name}
                          style={{
                            maxHeight: "100%",
                            maxWidth: "100%",
                            objectFit: "contain",
                            borderRadius: "10px",
                            filter: "drop-shadow(0 5px 10px rgba(0,0,0,0.1))",
                          }}
                        />
                      )}
                    </div>
                    <h4
                      style={{
                        fontSize: "18px",
                        color: "#333",
                        marginBottom: "10px",
                        fontWeight: "bold",
                      }}
                    >
                      {product.name}
                    </h4>

                    {/* شريط السنة والوقود في البطاقة */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "center",
                        gap: "10px",
                        marginBottom: "15px",
                      }}
                    >
                      <span
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "5px",
                          backgroundColor: "rgba(0,0,0,0.05)",
                          padding: "4px 10px",
                          borderRadius: "8px",
                          fontSize: "12px",
                          color: "#555",
                          fontWeight: "bold",
                        }}
                      >
                        <Calendar size={14} color="#777" />{" "}
                        {product.year || "2024"}
                      </span>
                      <span
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "5px",
                          backgroundColor: "rgba(0,0,0,0.05)",
                          padding: "4px 10px",
                          borderRadius: "8px",
                          fontSize: "12px",
                          color: "#555",
                          fontWeight: "bold",
                        }}
                      >
                        <Fuel size={14} color="#777" />{" "}
                        {product.fuel || "بنزين"}
                      </span>
                    </div>

                    <span
                      style={{
                        color: "#333",
                        fontWeight: "900",
                        fontSize: "20px",
                      }}
                    >
                      {formatPrice(product.price)} دج
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>

      {/* التنبيه العائم */}
      <div
        style={{
          position: "fixed",
          bottom: showInfoBar ? "110px" : "-100px",
          left: "50%",
          transform: "translateX(-50%)",
          backgroundColor: "rgba(255,255,255,0.95)",
          padding: "10px 25px",
          borderRadius: "50px",
          boxShadow: "0 5px 20px rgba(0,0,0,0.15)",
          color: "#333",
          fontWeight: "bold",
          border: "1px solid #FFD700",
          transition: "bottom 0.5s ease",
          zIndex: 2000,
          display: "flex",
          alignItems: "center",
          gap: "10px",
          whiteSpace: "nowrap",
        }}
      >
        <span style={{ color: "#FFD700" }}>✨</span> متوفر الشحن والنقل لـ 58
        ولاية • إجراءات البيع مضمونة
      </div>

      {/* LUXURY DOCK */}
      <div
        style={{
          position: "fixed",
          bottom: "20px",
          left: "50%",
          transform: "translateX(-50%)",
          width: "94%",
          maxWidth: "400px",
          height: "70px",
          backgroundColor: "rgba(20, 20, 20, 0.85)",
          backdropFilter: "blur(20px)",
          borderRadius: "35px",
          boxShadow:
            "0 10px 40px rgba(0,0,0,0.4), inset 0 1px 1px rgba(255,255,255,0.1)",
          border: "1px solid rgba(255, 215, 0, 0.1)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "0 20px",
          zIndex: 10000,
        }}
      >
        <div
          onClick={() => window.open("https://facebook.com", "_blank")}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "3px",
            cursor: "pointer",
            opacity: 0.8,
            transition: "0.3s",
          }}
        >
          <Facebook size={20} color="#fff" strokeWidth={1.5} />
          <span style={{ fontSize: "9px", color: "#fff", fontWeight: "300" }}>
            فيسبوك
          </span>
        </div>

        <div
          onClick={() => window.open("https://tiktok.com", "_blank")}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "3px",
            cursor: "pointer",
            opacity: 0.8,
            transition: "0.3s",
          }}
        >
          <Music size={20} color="#fff" strokeWidth={1.5} />
          <span style={{ fontSize: "9px", color: "#fff", fontWeight: "300" }}>
            تيك توك
          </span>
        </div>

        <div
          onClick={() => window.open("https://wa.me/213773656968", "_blank")}
          style={{
            width: "55px",
            height: "55px",
            backgroundColor: "#111",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transform: "translateY(-20px)",
            boxShadow:
              "0 0 0 5px rgba(20,20,20,0.85), 0 10px 20px rgba(255, 215, 0, 0.3)",
            border: "1px solid #FFD700",
            cursor: "pointer",
            transition: "0.3s",
          }}
        >
          <MessageCircle size={26} color="#FFD700" fill="#FFD700" />
        </div>

        <div
          onClick={() => window.open("https://instagram.com", "_blank")}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "3px",
            cursor: "pointer",
            opacity: 0.8,
            transition: "0.3s",
          }}
        >
          <Instagram size={20} color="#fff" strokeWidth={1.5} />
          <span style={{ fontSize: "9px", color: "#fff", fontWeight: "300" }}>
            انستغرام
          </span>
        </div>

        <div
          onClick={() => window.open("tel:0773656968", "_self")}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "3px",
            cursor: "pointer",
            opacity: 0.8,
            transition: "0.3s",
          }}
        >
          <Phone size={20} color="#fff" strokeWidth={1.5} />
          <span style={{ fontSize: "9px", color: "#fff", fontWeight: "300" }}>
            اتصل
          </span>
        </div>
      </div>
    </div>
  );
}