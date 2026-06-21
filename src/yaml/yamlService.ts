import { Document, parseDocument, stringify, YAMLError } from 'yaml';
import type { ComposeDocument, ServiceDefinition, ValidationError, Position } from '../types';
import { SERVICE_KEYS, TOP_LEVEL_KEYS, PORT_FORMAT_REGEX } from './schema';

export class YamlService {
  parse(content: string): ComposeDocument {
    const doc = parseDocument(content);
    const json = doc.toJSON() ?? {};
    return {
      version: json.version,
      services: json.services ?? {},
      networks: json.networks,
      volumes: json.volumes,
    };
  }

  stringify(doc: ComposeDocument): string {
    const obj: Record<string, unknown> = {};
    if (doc.version) {
      obj.version = doc.version;
    }
    obj.services = doc.services;
    if (doc.networks && Object.keys(doc.networks).length > 0) {
      obj.networks = doc.networks;
    }
    if (doc.volumes && Object.keys(doc.volumes).length > 0) {
      obj.volumes = doc.volumes;
    }
    return stringify(obj, { lineWidth: 120 });
  }

  parsePreservingComments(content: string): Document {
    return parseDocument(content);
  }

  stringifyDocument(doc: Document): string {
    return doc.toString({ lineWidth: 120 });
  }

  validate(content: string): ValidationError[] {
    const errors: ValidationError[] = [];
    const doc = parseDocument(content);

    // Syntax errors from YAML parser
    for (const err of doc.errors) {
      errors.push(this.yamlErrorToValidation(err, 'error'));
    }
    for (const warn of doc.warnings) {
      errors.push(this.yamlErrorToValidation(warn, 'warning'));
    }

    // Semantic validation
    const json = doc.toJSON();
    if (!json || typeof json !== 'object') {
      return errors;
    }

    // Check top-level keys
    const topKeys = Object.keys(json);
    for (const key of topKeys) {
      if (!(TOP_LEVEL_KEYS as readonly string[]).includes(key) && !key.startsWith('x-')) {
        errors.push({
          message: `Unknown top-level key: "${key}"`,
          range: this.findKeyRange(content, key, 0),
          severity: 'warning',
          code: 'unknown-top-level-key',
        });
      }
    }

    // Check services
    if (json.services && typeof json.services === 'object') {
      for (const [serviceName, service] of Object.entries(json.services)) {
        if (!service || typeof service !== 'object') {
          continue;
        }
        this.validateService(content, serviceName, service as Record<string, unknown>, errors);
      }
    }

    return errors;
  }

  addService(doc: ComposeDocument, service: ServiceDefinition & { name: string }): ComposeDocument {
    const { name, ...definition } = service;
    return {
      ...doc,
      services: {
        ...doc.services,
        [name]: definition,
      },
    };
  }

  removeService(doc: ComposeDocument, name: string): ComposeDocument {
    const { [name]: _, ...remaining } = doc.services;
    return {
      ...doc,
      services: remaining,
    };
  }

  updateService(doc: ComposeDocument, name: string, changes: Partial<ServiceDefinition>): ComposeDocument {
    const existing = doc.services[name];
    if (!existing) {
      return doc;
    }
    return {
      ...doc,
      services: {
        ...doc.services,
        [name]: { ...existing, ...changes },
      },
    };
  }

  private validateService(
    content: string,
    serviceName: string,
    service: Record<string, unknown>,
    errors: ValidationError[]
  ) {
    // Check service keys
    for (const key of Object.keys(service)) {
      if (!(SERVICE_KEYS as readonly string[]).includes(key) && !key.startsWith('x-')) {
        errors.push({
          message: `Unknown service key: "${key}" in service "${serviceName}"`,
          range: this.findKeyRange(content, key, 0),
          severity: 'warning',
          code: 'unknown-service-key',
        });
      }
    }

    // Service must have image or build
    if (!service.image && !service.build) {
      errors.push({
        message: `Service "${serviceName}" must specify either "image" or "build"`,
        range: this.findKeyRange(content, serviceName, 0),
        severity: 'error',
        code: 'missing-image-or-build',
      });
    }

    // Validate ports format
    if (Array.isArray(service.ports)) {
      for (const port of service.ports) {
        const portStr = String(port);
        // Simple check: allow "8080:80", "8080:80/tcp", "8080", "8080-8090:80-90"
        if (portStr.includes(':') && !PORT_FORMAT_REGEX.test(portStr) && !portStr.includes('-')) {
          errors.push({
            message: `Invalid port format: "${portStr}" (expected "host:container")`,
            range: this.findKeyRange(content, portStr, 0),
            severity: 'warning',
            code: 'invalid-port-format',
          });
        }
      }
    }
  }

  private yamlErrorToValidation(err: YAMLError, severity: 'error' | 'warning'): ValidationError {
    const pos = err.pos ?? [0, 0];
    return {
      message: err.message,
      range: {
        start: { line: 0, character: pos[0] },
        end: { line: 0, character: pos[1] },
      },
      severity,
    };
  }

  private findKeyRange(content: string, key: string, startLine: number): { start: Position; end: Position } {
    const lines = content.split('\n');
    for (let i = startLine; i < lines.length; i++) {
      const col = lines[i].indexOf(key);
      if (col !== -1) {
        return {
          start: { line: i, character: col },
          end: { line: i, character: col + key.length },
        };
      }
    }
    return {
      start: { line: 0, character: 0 },
      end: { line: 0, character: 0 },
    };
  }
}
