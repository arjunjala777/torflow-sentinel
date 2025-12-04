import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import * as topojson from 'topojson-client';
import { TraceSession, TorNode, NodeType } from '../types';

interface Props {
  trace: TraceSession;
  currentStep: number;
  viewMode: 'topology' | 'map';
}

const NetworkGraph: React.FC<Props> = ({ trace, currentStep, viewMode }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 400 });
  const [worldData, setWorldData] = useState<any>(null);

  // Colors based on Node Type (Matches Screenshot)
  const getNodeColor = (type: NodeType) => {
    switch (type) {
      case NodeType.SOURCE: return '#ffffff'; // White
      case NodeType.GUARD: return '#00ff00';  // Green
      case NodeType.MIDDLE: return '#2a9fff'; // Blue
      case NodeType.EXIT: return '#ff2a2a';   // Red
      case NodeType.DESTINATION: return '#ffcc00'; // Yellow
      default: return '#cccccc';
    }
  };

  const getNodeLabelShort = (type: NodeType) => {
      switch (type) {
        case NodeType.SOURCE: return 'SRC';
        case NodeType.GUARD: return 'G';
        case NodeType.MIDDLE: return 'M';
        case NodeType.EXIT: return 'E';
        case NodeType.DESTINATION: return 'DST';
        default: return '?';
      }
  };

  useEffect(() => {
    fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json')
      .then(response => response.json())
      .then(topology => {
        setWorldData(topojson.feature(topology, topology.objects.countries));
      })
      .catch(err => console.error("Failed to load map data", err));
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        const { width, height } = containerRef.current.getBoundingClientRect();
        setDimensions({ width, height });
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!svgRef.current || !trace) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const { width, height } = dimensions;

    // --- VIEW MODE: TOPOLOGY (Linear Circuit Logic) ---
    if (viewMode === 'topology') {
        const padding = 60;
        const availableWidth = width - (padding * 2);
        const spacing = availableWidth / (trace.nodes.length - 1);

        const xScale = (i: number) => padding + (i * spacing);
        const centerY = height / 2;

        // Draw Dashed Line Background
        svg.append("line")
            .attr("x1", xScale(0))
            .attr("y1", centerY)
            .attr("x2", xScale(trace.nodes.length - 1))
            .attr("y2", centerY)
            .attr("stroke", "#333")
            .attr("stroke-width", 2)
            .attr("stroke-dasharray", "4,4");
        
        // Active Line Animation
        if (currentStep > 0) {
             svg.append("line")
            .attr("x1", xScale(0))
            .attr("y1", centerY)
            .attr("x2", xScale(Math.min(currentStep, trace.nodes.length - 1)))
            .attr("y2", centerY)
            .attr("stroke", getNodeColor(NodeType.GUARD)) // Use Guard Green for active path
            .attr("stroke-width", 2)
            .attr("stroke-dasharray", "4,4")
            .attr("class", "animate-pulse");
        }

        // Draw Nodes
        const nodes = svg.selectAll("g.node")
            .data(trace.nodes)
            .enter()
            .append("g")
            .attr("transform", (d, i) => `translate(${xScale(i)}, ${centerY})`);

        // Outer Ring (Selection/Glow)
        nodes.append("circle")
            .attr("r", 22)
            .attr("fill", "none")
            .attr("stroke", (d) => getNodeColor(d.type))
            .attr("stroke-width", 2)
            .attr("opacity", 0.3);

        // Main Circle
        nodes.append("circle")
            .attr("r", 18)
            .attr("fill", "#050505")
            .attr("stroke", (d) => getNodeColor(d.type))
            .attr("stroke-width", 3);
        
        // Inner Label (Short)
        nodes.append("text")
            .attr("dy", 4)
            .attr("text-anchor", "middle")
            .attr("fill", "#ffffff")
            .attr("font-size", "10px")
            .attr("font-family", "monospace")
            .attr("font-weight", "bold")
            .text((d) => getNodeLabelShort(d.type));

        // Bottom Details
        const details = nodes.append("g")
            .attr("transform", "translate(0, 40)");

        details.append("text")
            .attr("text-anchor", "middle")
            .attr("fill", "#666")
            .attr("font-size", "10px")
            .attr("font-family", "monospace")
            .text((d) => d.ip);
        
        details.append("text")
            .attr("dy", 12)
            .attr("text-anchor", "middle")
            .attr("fill", "#444")
            .attr("font-size", "9px")
            .attr("font-family", "monospace")
            .text((d) => d.geo.country);

        details.append("text")
            .attr("dy", 24)
            .attr("text-anchor", "middle")
            .attr("fill", "#333")
            .attr("font-size", "9px")
            .attr("font-family", "monospace")
            .text((d) => d.asn);

    } 
    // --- VIEW MODE: MAP (Geo Location) ---
    else if (viewMode === 'map' && worldData) {
        // Adjust projection to fit the map nicely in the container
        // Using geoMercator with scaling relative to width
        const projection = d3.geoMercator()
            .fitSize([width, height], worldData)
            .scale(width / 6.5) // Slight adjustment to zoom out a bit more
            .translate([width / 2, height / 1.6]);

        const pathGenerator = d3.geoPath().projection(projection);

        // Map Background
        svg.append("g")
            .selectAll("path")
            .data(worldData.features)
            .enter()
            .append("path")
            .attr("d", pathGenerator as any)
            .attr("fill", "#111")
            .attr("stroke", "#222")
            .attr("stroke-width", 0.5);

        const projectedNodes = trace.nodes.map(n => {
            const coords = projection([n.geo.lng, n.geo.lat]);
            return coords ? { ...n, x: coords[0], y: coords[1] } : null;
        }).filter(n => n !== null) as (TorNode & { x: number, y: number })[];

        if (projectedNodes.length > 0) {
            // Draw Links (Curved Paths)
            const linkData = [];
            for (let i = 0; i < projectedNodes.length - 1; i++) {
                linkData.push({ 
                    source: projectedNodes[i], 
                    target: projectedNodes[i+1],
                    active: i < currentStep // Is this link part of the already traversed path?
                });
            }

            // Draw inactive links first
            svg.selectAll("path.link-inactive")
                .data(linkData)
                .enter()
                .append("path")
                .attr("d", d => {
                    const dx = d.target.x - d.source.x,
                          dy = d.target.y - d.source.y,
                          dr = Math.sqrt(dx * dx + dy * dy) * 1.5;
                    return `M${d.source.x},${d.source.y}A${dr},${dr} 0 0,1 ${d.target.x},${d.target.y}`;
                })
                .attr("fill", "none")
                .attr("stroke", "#333") 
                .attr("stroke-width", 1)
                .attr("stroke-dasharray", "3,3");

            // Draw active links on top
             svg.selectAll("path.link-active")
                .data(linkData.filter(d => d.active))
                .enter()
                .append("path")
                .attr("d", d => {
                    const dx = d.target.x - d.source.x,
                          dy = d.target.y - d.source.y,
                          dr = Math.sqrt(dx * dx + dy * dy) * 1.5;
                    return `M${d.source.x},${d.source.y}A${dr},${dr} 0 0,1 ${d.target.x},${d.target.y}`;
                })
                .attr("fill", "none")
                .attr("stroke", "#00ff00") 
                .attr("stroke-width", 2)
                .attr("stroke-dasharray", "5,5")
                .attr("class", "animate-pulse");

            // Nodes
            const groups = svg.selectAll("g.node")
                .data(projectedNodes)
                .enter()
                .append("g")
                .attr("transform", d => `translate(${d.x}, ${d.y})`);

            // Glow for all nodes
            groups.append("circle")
                .attr("r", 8)
                .attr("fill", (d) => getNodeColor(d.type))
                .attr("fill-opacity", 0.2);

            // Active node pulse
            const activeNodeIndex = Math.min(currentStep, projectedNodes.length - 1);
            
            // Core node
            groups.append("circle")
                .attr("r", 4)
                .attr("fill", (d) => getNodeColor(d.type))
                .attr("stroke", "#000")
                .attr("stroke-width", 1);
            
            // Add pulse effect to active node
            groups.filter((d, i) => i === activeNodeIndex)
                .append("circle")
                .attr("r", 12)
                .attr("fill", "none")
                .attr("stroke", (d) => getNodeColor(d.type))
                .attr("stroke-width", 2)
                .attr("class", "animate-ping");

            // Labels for Source/Exit/Dest
            const labeledGroups = groups.filter((d) => 
                d.type === NodeType.SOURCE || d.type === NodeType.EXIT || d.type === NodeType.DESTINATION
            );

            // Tooltip-style labels on map
            const labelBg = labeledGroups.append("g").attr("transform", "translate(10, -10)");
            
            labelBg.append("rect")
                .attr("fill", "rgba(5,5,5,0.9)")
                .attr("stroke", "#333")
                .attr("rx", 2)
                .attr("x", -5)
                .attr("y", -10)
                .attr("width", 110)
                .attr("height", 32);
            
            labelBg.append("text")
                .attr("fill", (d) => getNodeColor(d.type))
                .attr("font-size", "10px")
                .attr("font-weight", "bold")
                .attr("font-family", "monospace")
                .text(d => d.type.toUpperCase());
            
            labelBg.append("text")
                .attr("dy", 14)
                .attr("fill", "#aaa")
                .attr("font-size", "9px")
                .attr("font-family", "monospace")
                .text(d => `${d.ip} (${d.geo.country})`);
        }
    }

  }, [trace, dimensions, currentStep, viewMode, worldData]);

  return (
    <div ref={containerRef} className="w-full h-full bg-tor-panel rounded border border-tor-border p-4 relative overflow-hidden">
        {/* Title Overlay */}
        <div className="absolute top-4 left-4 z-10">
            <span className="text-tor-green text-xs font-mono border border-tor-green/30 px-2 py-1 bg-tor-green/10">
                {viewMode === 'topology' ? 'LIVE CIRCUIT TOPOLOGY' : 'GLOBAL INTERCEPT MAP'}
            </span>
        </div>
        
        {viewMode === 'map' && (
            <div className="absolute top-4 left-40 z-10">
                <span className="text-gray-500 text-xs font-mono">
                    Scroll to Zoom • Drag to Pan
                </span>
            </div>
        )}

        <svg ref={svgRef} width={dimensions.width} height={dimensions.height} className="w-full h-full" />
    </div>
  );
};

export default NetworkGraph;