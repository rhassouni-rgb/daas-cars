"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShoppingBag, Search, Menu, X, ChevronRight, Ruler, TreePine, ShieldCheck } from "lucide-react";
import { client } from "@/sanity/lib/client";
import imageUrlBuilder from "@sanity/image-url";

// إعداد أداة الصور
const builder = imageUrlBuilder(client);
function urlFor(source: any) { return source ? builder.image(source) : null; }

// --- إعدادات الأنيميشن (Apple Style Easing) ---
const transition = { duration: 0.8, ease: [0.16, 1, 0.3, 1] };
const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition }
};
const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

export default function MaisonElite() {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [loading, setLoading] = useState(true);

  // جلب البيانات
  useEffect(() => {
    const fetchData = async () => {
      try {
        const pData = await client.fetch(`*[_type == "product"]{..., "category": category->categoryId}`);
        const cData = await client.fetch(`*[_type == "category"] | order(_createdAt asc)`);
        setProducts(pData);
        setCategories(cData);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching data:", error);
        setLoading(false);
      }
    };
    fetchData();

    // تأثير الـ Navbar الزجاجي عند النزول
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleOrder = () => {
    const msg = `طلب استفسار عن القطعة: ${selectedProduct.name}\nالسعر: ${selectedProduct.price} دج\nالمقاسات: ${selectedProduct.dimensions || 'غير محدد'}`;
    window.open(`https://wa.me/213773656968?text=${encodeURIComponent(msg)}`, "_blank");
  };

  if (loading) {
    return (
      <div style={{ height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#fbfbfd" }}>
        <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.5 }}>
          <span style={{ fontSize: "24px", fontWeight: "600", letterSpacing: "2px", color: "#1d1d1f" }}>MAISON ELITE</span>
        </motion.div>
      </div>
    );
  }

  const filteredProducts = activeCategory === "all" ? products : products.filter(p => p.category === activeCategory);

  return (
    <div style={{ backgroundColor: "#fbfbfd", minHeight: "100vh", color: "#1d1d1f", fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif", direction: "rtl", overflowX: "hidden" }}>
      
      {/* ================= NAVBAR (Apple Glassmorphism) ================= */}
      <motion.nav 
        initial={{ y: -100 }} animate={{ y: 0 }} transition={transition}
        style={{
          position: "fixed", top: 0, left: 0, right: 0, zIndex: 9999,
          padding: "0 24px", height: "64px", display: "flex", alignItems: "center", justifyContent: "space-between",
          backgroundColor: isScrolled ? "rgba(251, 251, 253, 0.8)" : "transparent",
          backdropFilter: isScrolled ? "saturate(180%) blur(20px)" : "none",
          borderBottom: isScrolled ? "1px solid rgba(0,0,0,0.05)" : "1px solid transparent",
          transition: "all 0.4s ease"
        }}
      >
        <div style={{ fontWeight: "700", fontSize: "20px", letterSpacing: "-0.5px", cursor: "pointer" }} onClick={() => setSelectedProduct(null)}>
          ELITE <span style={{ fontWeight: "400", color: "#86868b" }}>HOME</span>
        </div>
        <div style={{ display: "flex", gap: "32px", alignItems: "center" }}>
          <div style={{ display: "none", gap: "24px" }} className="md-flex">
            {categories.map(c => (
              <span key={c._id} onClick={() => { setActiveCategory(c.categoryId); setSelectedProduct(null); }} style={{ fontSize: "12px", fontWeight: activeCategory === c.categoryId ? "600" : "400", color: activeCategory === c.categoryId ? "#1d1d1f" : "#86868b", cursor: "pointer", transition: "color 0.2s" }}>
                {c.name}
              </span>
            ))}
          </div>
          <Search size={18} color="#1d1d1f" style={{ cursor: "pointer" }} />
          <ShoppingBag size={18} color="#1d1d1f" style={{ cursor: "pointer" }} />
        </div>
      </motion.nav>

      {/* ================= MAIN CONTENT ================= */}
      <AnimatePresence mode="wait">
        {!selectedProduct ? (
          <motion.main key="gallery" initial="hidden" animate="visible" exit={{ opacity: 0, y: -20 }} transition={transition} style={{ paddingTop: "120px", paddingBottom: "100px" }}>
            
            {/* HERO SECTION */}
            <motion.section variants={fadeUp} style={{ textAlign: "center", padding: "60px 20px 80px", maxWidth: "900px", margin: "0 auto" }}>
              <h1 style={{ fontSize: "clamp(48px, 8vw, 80px)", fontWeight: "700", letterSpacing: "-2px", lineHeight: "1.05", marginBottom: "24px" }}>
                الفخامة، <br /><span style={{ color: "#86868b" }}>في كل زاوية.</span>
              </h1>
              <p style={{ fontSize: "clamp(18px, 3vw, 24px)", color: "#86868b", fontWeight: "400", maxWidth: "600px", margin: "0 auto" }}>
                نصمم مساحات تعكس هويتك. اكتشف تشكيلتنا الجديدة من الأثاث المصنوع بأعلى المعايير.
              </p>
            </motion.section>

            {/* PRODUCT GRID */}
            <motion.section variants={staggerContainer} style={{ maxWidth: "1400px", margin: "0 auto", padding: "0 24px", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))", gap: "40px" }}>
              {filteredProducts.map(product => (
                <motion.div key={product._id} variants={fadeUp} onClick={() => setSelectedProduct(product)} style={{ cursor: "pointer", group: "true" }}>
                  <div style={{ 
                    backgroundColor: "#f5f5f7", borderRadius: "24px", overflow: "hidden", aspectRatio: "4/5",
                    position: "relative", marginBottom: "20px"
                  }}>
                    <motion.img 
                      whileHover={{ scale: 1.03 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                      src={urlFor(product.image)?.width(800).url()} 
                      style={{ width: "100%", height: "100%", objectFit: "cover" }} 
                      alt={product.name} 
                    />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <h3 style={{ fontSize: "20px", fontWeight: "600", letterSpacing: "-0.5px", margin: "0 0 4px 0" }}>{product.name}</h3>
                      <p style={{ color: "#86868b", margin: 0, fontSize: "14px" }}>{product.category}</p>
                    </div>
                    <span style={{ fontSize: "18px", fontWeight: "600" }}>{product.price} دج</span>
                  </div>
                </motion.div>
              ))}
            </motion.section>
          </motion.main>
        ) : (
          
          /* ================= PRODUCT DETAILS (Apple Split-Screen Style) ================= */
          <motion.main key="product" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={transition} style={{ paddingTop: "64px", minHeight: "100vh", display: "flex", flexWrap: "wrap" }}>
            
            {/* Left Side (Sticky Image) */}
            <div style={{ flex: "1 1 50%", backgroundColor: "#f5f5f7", minHeight: "50vh", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden" }}>
              <button onClick={() => setSelectedProduct(null)} style={{ position: "absolute", top: "40px", right: "40px", background: "rgba(255,255,255,0.8)", backdropFilter: "blur(10px)", border: "none", borderRadius: "50%", width: "40px", height: "40px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", zIndex: 10 }}>
                <X size={20} color="#1d1d1f" />
              </button>
              <motion.img 
                initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                src={urlFor(selectedProduct.image)?.url()} 
                style={{ width: "80%", maxHeight: "80vh", objectFit: "contain", mixBlendMode: "multiply" }} 
              />
            </div>

            {/* Right Side (Scrollable Details) */}
            <div style={{ flex: "1 1 50%", padding: "clamp(40px, 8vw, 100px)", display: "flex", flexDirection: "column", justifyContent: "center" }}>
              <motion.div variants={staggerContainer} initial="hidden" animate="visible">
                <motion.span variants={fadeUp} style={{ color: "#f56900", fontSize: "12px", fontWeight: "700", letterSpacing: "1px", textTransform: "uppercase" }}>
                  جديد
                </motion.span>
                <motion.h1 variants={fadeUp} style={{ fontSize: "clamp(32px, 5vw, 56px)", fontWeight: "700", letterSpacing: "-1.5px", margin: "16px 0", lineHeight: "1.1" }}>
                  {selectedProduct.name}
                </motion.h1>
                <motion.p variants={fadeUp} style={{ fontSize: "28px", fontWeight: "400", color: "#86868b", marginBottom: "40px" }}>
                  {selectedProduct.price} دج
                </motion.p>

                {/* Specs Grid */}
                <motion.div variants={fadeUp} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", marginBottom: "48px" }}>
                  <div style={{ borderBottom: "1px solid #d2d2d7", paddingBottom: "16px" }}>
                    <Ruler size={24} color="#1d1d1f" style={{ marginBottom: "12px" }} />
                    <div style={{ fontSize: "12px", color: "#86868b", fontWeight: "500", marginBottom: "4px" }}>المقاسات</div>
                    <div style={{ fontSize: "16px", fontWeight: "600" }}>{selectedProduct.dimensions || "متوفرة عند الطلب"}</div>
                  </div>
                  <div style={{ borderBottom: "1px solid #d2d2d7", paddingBottom: "16px" }}>
                    <TreePine size={24} color="#1d1d1f" style={{ marginBottom: "12px" }} />
                    <div style={{ fontSize: "12px", color: "#86868b", fontWeight: "500", marginBottom: "4px" }}>المواد المستعملة</div>
                    <div style={{ fontSize: "16px", fontWeight: "600" }}>{selectedProduct.woodType || "خشب طبيعي فاخر"}</div>
                  </div>
                </motion.div>

                {/* Call to Action */}
                <motion.div variants={fadeUp}>
                  <button onClick={handleOrder} style={{
                    width: "100%", padding: "24px", backgroundColor: "#1d1d1f", color: "#fff", border: "none", borderRadius: "16px",
                    fontSize: "18px", fontWeight: "600", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "12px",
                    transition: "transform 0.2s ease, background 0.2s ease"
                  }}
                  onMouseOver={(e) => e.currentTarget.style.backgroundColor = "#333336"}
                  onMouseOut={(e) => e.currentTarget.style.backgroundColor = "#1d1d1f"}
                  >
                    شراء عبر الواتساب <ChevronRight size={20} />
                  </button>
                  <p style={{ textAlign: "center", fontSize: "12px", color: "#86868b", marginTop: "16px" }}>
                    ضمان 5 سنوات. خدمة التوصيل والتركيب متوفرة مجاناً في العاصمة.
                  </p>
                </motion.div>
              </motion.div>
            </div>
          </motion.main>
        )}
      </AnimatePresence>

      <style jsx global>{`
        @media (min-width: 768px) { .md-flex { display: flex !important; } }
        /* Smooth scrolling behavior for the whole page */
        html { scroll-behavior: smooth; }
        /* Apple specific text rendering */
        body { -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
      `}</style>
    </div>
  );
}