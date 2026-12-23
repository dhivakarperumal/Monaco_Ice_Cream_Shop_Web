import { useEffect, useState } from "react";
import api from "../../api";


const Home = () => {
  const [offerBanners, setOfferBanners] = useState([]);
  const [bannersLoading, setBannersLoading] = useState(true);

  useEffect(() => {
    let active = true;

    api.get("/banners", { params: { type: "offer" } })
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new Error("The banner API returned an invalid response.");
        }
        if (active) {
          setOfferBanners(data.filter((banner) => banner?.active && banner.type === "offer" && banner.image));
        }
      })
      .catch((error) => {
        console.error("Could not load homepage offer banners:", error);
      })
      .finally(() => {
        if (active) setBannersLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <>
    <h1>hello</h1>
    </>
  );
};

export default Home;
