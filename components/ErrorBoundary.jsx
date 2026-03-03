import React, { Component } from "react";
import { ErrorFallback } from "@/components/ErrorFallback";

/**
 * Error boundaries must be class components because React only provides 
 * error boundary functionality through lifecycle methods (componentDidCatch 
 * and getDerivedStateFromError) which are not available in functional components.
 * https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };}

  static defaultProps = {
    FallbackComponent: ErrorFallback,};

  static getDerivedStateFromError(error) {
    return { error };}

  componentDidCatch(error, info) {
    if (typeof this.props.onError === "function") {
      this.props.onError(error, info.componentStack);}
  }

  resetError = () => {
    this.setState({ error: null });};

  render() {
    const { FallbackComponent } = this.props;

    if (this.state.error && FallbackComponent) {
      return (<FallbackComponent error={this.state.error} resetError={this.resetError}/>);
    }
    return this.props.children;
  }
}