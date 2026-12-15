import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Banner from ".";

const cloudinaryImage =
  "https://res.cloudinary.com/abrigo/image/upload/v123/cachorros/flor.jpg";
const title = "Nossos Doguinhos";
const description = "Encontre seu novo amigo.";

describe("Banner", () => {
  it("entrega recortes do Cloudinary adequados para desktop e mobile", () => {
    const { container } = render(
      <Banner image={cloudinaryImage} title={title} description={description} />,
    );

    const mobileSource = container.querySelector(
      'source[media="(max-width: 768px)"]',
    );
    const desktopImage = container.querySelector("picture img");

    expect(mobileSource?.getAttribute("srcset")).toContain("w_384,h_216");
    expect(mobileSource?.getAttribute("srcset")).toContain("w_768,h_432");
    expect(desktopImage?.getAttribute("src")).toContain("w_1920,h_640");
    expect(desktopImage?.getAttribute("srcset")).toContain("w_1280,h_427");
  });

  it("expande somente após carregar a foto e volta ao formato compacto em caso de erro", () => {
    const { container, rerender } = render(<Banner title={title} description={description} />);
    const banner = container.querySelector("[data-image-ready]");

    expect(container.querySelector("picture")).toBeNull();
    expect(banner?.getAttribute("data-image-ready")).toBe("false");

    rerender(<Banner image={cloudinaryImage} title={title} description={description} />);
    const image = container.querySelector("picture img");
    if (!image) throw new Error("A foto do banner não está presente");

    expect(banner?.getAttribute("data-image-ready")).toBe("false");

    fireEvent.load(image);
    expect(banner?.getAttribute("data-image-ready")).toBe("true");
    const heading = screen.getByRole("heading", { name: title, level: 1 });
    const bannerDescription = screen.getByText(description);
    expect(heading.nextElementSibling).toBe(bannerDescription);
    expect(banner?.contains(bannerDescription)).toBe(true);

    fireEvent.error(image);
    expect(banner?.getAttribute("data-image-ready")).toBe("false");
    expect(screen.getByRole("heading", { name: title, level: 1 })).toBeTruthy();
  });
});
